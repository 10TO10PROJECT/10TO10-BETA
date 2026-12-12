// 앱의 네이버 지도 화면(탐색 지도 · 학원 상세 위치)을 웹 네이버 지도 SDK 로 옮긴 것.
import { useEffect, useRef, useState } from "react";
import { loadNaverMapScript } from "@/utils/naverMap";
import { logError } from "@/lib/errorLogger";
import markerIcon from "@/assets/app/explore/marker.png";

// 이 화면이 쓰는 만큼만 적은 네이버 지도 SDK 타입
type NaverLatLng = object;
type NaverBounds = object;
interface NaverMap {
  setCenter: (center: NaverLatLng) => void;
  setZoom: (zoom: number) => void;
  fitBounds: (bounds: NaverBounds, margin: { top: number; right: number; bottom: number; left: number }) => void;
  destroy: () => void;
}
interface NaverMarker {
  setMap: (map: NaverMap | null) => void;
}
interface NaverMaps {
  Map: new (element: HTMLElement, options: { center: NaverLatLng; zoom: number; logoControl?: boolean; mapTypeControl?: boolean }) => NaverMap;
  LatLng: new (lat: number, lng: number) => NaverLatLng;
  LatLngBounds: new (southWest: NaverLatLng, northEast: NaverLatLng) => NaverBounds;
  Marker: new (options: { position: NaverLatLng; map: NaverMap; icon: object }) => NaverMarker;
  Size: new (width: number, height: number) => object;
  Point: new (x: number, y: number) => object;
  Event: { addListener: (target: object, eventName: string, handler: () => void) => unknown };
}

export interface MapPoint {
  lat: number;
  lng: number;
}

/** 학원 좌표가 하나도 없을 때만 쓰는 기본 카메라 중심(서울시청) */
const FALLBACK_CENTER: MapPoint = { lat: 37.5666102, lng: 126.9783881 };
const DEFAULT_ZOOM = 14;
const SINGLE_POINT_ZOOM = 15;
const FIT_PADDING = 48;
const MARKER_WIDTH = 34;
const MARKER_HEIGHT = 40;
const MAP_LOAD_ERROR = "지도를 불러오지 못했어요.";

async function loadNaverMaps(): Promise<NaverMaps> {
  const clientId: unknown = import.meta.env.VITE_NAVER_MAP_CLIENT_ID;
  if (typeof clientId !== "string" || clientId === "") throw new Error("네이버 지도 키가 설정되지 않았습니다.");
  await loadNaverMapScript(clientId);
  const maps: NaverMaps | undefined = window.naver?.maps;
  if (!maps?.Map) throw new Error("네이버 지도 API를 초기화할 수 없습니다.");
  return maps;
}

function boundsOf(points: MapPoint[]): { southWest: MapPoint; northEast: MapPoint; center: MapPoint } {
  const lats = points.map((point) => point.lat);
  const lngs = points.map((point) => point.lng);
  const southWest = { lat: Math.min(...lats), lng: Math.min(...lngs) };
  const northEast = { lat: Math.max(...lats), lng: Math.max(...lngs) };
  return {
    southWest,
    northEast,
    center: { lat: (southWest.lat + northEast.lat) / 2, lng: (southWest.lng + northEast.lng) / 2 },
  };
}

function addMarker(maps: NaverMaps, map: NaverMap, point: MapPoint, onClick?: () => void): NaverMarker {
  const marker = new maps.Marker({
    position: new maps.LatLng(point.lat, point.lng),
    map,
    icon: {
      url: markerIcon,
      size: new maps.Size(MARKER_WIDTH, MARKER_HEIGHT),
      scaledSize: new maps.Size(MARKER_WIDTH, MARKER_HEIGHT),
      anchor: new maps.Point(MARKER_WIDTH / 2, MARKER_HEIGHT / 2),
    },
  });
  if (onClick) maps.Event.addListener(marker, "click", onClick);
  return marker;
}

interface MapHandle {
  maps: NaverMaps;
  map: NaverMap;
}

/** 지도 SDK 를 불러와 [containerRef] 에 지도를 만든다. 처음 중심은 만들 때의 [initialCenter] 다. */
function useNaverMap(initialCenter: MapPoint) {
  const containerRef = useRef<HTMLDivElement>(null);
  const initialCenterRef = useRef(initialCenter);
  const [handle, setHandle] = useState<MapHandle | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let created: NaverMap | null = null;
    loadNaverMaps()
      .then((maps) => {
        if (cancelled || !containerRef.current) return;
        const { lat, lng } = initialCenterRef.current;
        created = new maps.Map(containerRef.current, {
          center: new maps.LatLng(lat, lng),
          zoom: DEFAULT_ZOOM,
          logoControl: false,
          mapTypeControl: false,
        });
        setHandle({ maps, map: created });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        logError("ExploreMap", error);
        setFailed(true);
      });
    return () => {
      cancelled = true;
      created?.destroy();
    };
  }, []);

  return { containerRef, handle, failed };
}

const MapLoadError = () => (
  <div className="absolute inset-0 flex items-center justify-center bg-app-gray-50 text-body-md text-app-gray-600">
    {MAP_LOAD_ERROR}
  </div>
);

export interface MapAcademy extends MapPoint {
  id: number;
}

interface ExploreAcademyMapProps {
  academies: MapAcademy[];
  /** 고른 지역을 구분하는 값. 지역이 바뀔 때만 카메라를 학원 위치에 다시 맞춘다. */
  regionKey: string;
  onSelect: (academyId: number) => void;
  /** 지도의 빈 곳을 눌렀을 때 */
  onBackgroundClick: () => void;
}

/** 탐색 > 학원 > 지도. 학원마다 마커를 찍고, 마커를 누르면 [onSelect] 를 부른다. */
export const ExploreAcademyMap = ({ academies, regionKey, onSelect, onBackgroundClick }: ExploreAcademyMapProps) => {
  // 학원 목록이 이미 있으면 처음부터 그 근처를 보여 줘 서울이 잠깐 보이지 않게 한다.
  const { containerRef, handle, failed } = useNaverMap(
    academies.length > 0 ? boundsOf(academies).center : FALLBACK_CENTER,
  );
  const markersRef = useRef<NaverMarker[]>([]);
  // 같은 지역에서 검색어·과목만 바꿀 때는 사용자가 옮긴 지도를 그대로 둔다.
  const fittedRegionRef = useRef<string | null>(null);
  const callbacksRef = useRef({ onSelect, onBackgroundClick });
  callbacksRef.current = { onSelect, onBackgroundClick };

  useEffect(() => {
    if (!handle) return;
    handle.maps.Event.addListener(handle.map, "click", () => callbacksRef.current.onBackgroundClick());
  }, [handle]);

  useEffect(() => {
    if (!handle) return;
    const { maps, map } = handle;
    markersRef.current.forEach((marker) => marker.setMap(null));
    markersRef.current = academies.map((academy) =>
      addMarker(maps, map, academy, () => callbacksRef.current.onSelect(academy.id)),
    );

    if (academies.length === 0 || fittedRegionRef.current === regionKey) return;
    fittedRegionRef.current = regionKey;
    if (academies.length === 1) {
      map.setCenter(new maps.LatLng(academies[0].lat, academies[0].lng));
      map.setZoom(SINGLE_POINT_ZOOM);
      return;
    }
    const { southWest, northEast } = boundsOf(academies);
    map.fitBounds(
      new maps.LatLngBounds(
        new maps.LatLng(southWest.lat, southWest.lng),
        new maps.LatLng(northEast.lat, northEast.lng),
      ),
      { top: FIT_PADDING, right: FIT_PADDING, bottom: FIT_PADDING, left: FIT_PADDING },
    );
  }, [handle, academies, regionKey]);

  return (
    <div className="absolute inset-0">
      <div ref={containerRef} className="h-full w-full" />
      {failed && <MapLoadError />}
    </div>
  );
};

/** 학원 상세 > 홈 > 위치의 160px 지도. 학원 위치에 탐색 지도와 같은 마커를 찍는다. */
export const AcademyLocationMap = ({ center }: { center: MapPoint }) => {
  const { containerRef, handle, failed } = useNaverMap(center);
  const { lat, lng } = center;

  useEffect(() => {
    if (!handle) return;
    const marker = addMarker(handle.maps, handle.map, { lat, lng });
    handle.map.setCenter(new handle.maps.LatLng(lat, lng));
    return () => marker.setMap(null);
  }, [handle, lat, lng]);

  return (
    <div className="relative h-40 w-full overflow-hidden rounded-lg">
      <div ref={containerRef} className="h-full w-full" />
      {failed && <MapLoadError />}
    </div>
  );
};
