// 앱 seminar/widgets/checkin_qr_image.dart: 체크인 QR 을 흰 배경·여백이 있는 정사각 PNG 로 만든다.
// 웹은 화면에 그려 둔 react-qr-code 의 SVG(viewBox 한 칸 = QR 모듈 하나)를 캔버스에 옮겨 그린다.

/** QR 규격의 최소 여백(quiet zone) 모듈 수 */
const QUIET_ZONE_MODULES = 4;
/** 저장·공유할 QR PNG 한 변 크기(px) */
export const CHECKIN_QR_RENDER_SIZE_PX = 1024;
/** 최소 여백 = 크기 / 16 (1024px 에서 64px) */
const MIN_MARGIN_DIVISOR = 16;
const PNG_MIME_TYPE = "image/png";
const SVG_MIME_TYPE = "image/svg+xml;charset=utf-8";

interface CheckInQrLayout {
  moduleSize: number;
  margin: number;
}

/** size px 이미지 안의 QR 배치. 여백은 minMargin px 이상이면서 4모듈 이상이다. */
export function checkInQrLayout(moduleCount: number, size: number, minMargin: number): CheckInQrLayout {
  const moduleSize = Math.min((size - minMargin * 2) / moduleCount, size / (moduleCount + QUIET_ZONE_MODULES * 2));
  return { moduleSize, margin: (size - moduleSize * moduleCount) / 2 };
}

/** 체크인 QR 파일 이름(확장자 제외). 파일 이름에 못 쓰는 문자는 `_` 로 바꾼다. */
export function checkInQrFileBaseName(code: string): string {
  return `checkin_${code.replace(/[^A-Za-z0-9_-]/g, "_")}`;
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("QR 이미지를 불러오지 못했어요"));
    image.src = url;
  });
}

function canvasToPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("QR 이미지를 PNG로 만들지 못했어요"))),
      PNG_MIME_TYPE,
    );
  });
}

/**
 * 화면의 QR(svg)과 같은 데이터만 그린 size px 정사각 PNG. 코드 문자열은 넣지 않는다.
 * 여백은 `size / 16` px 과 4모듈 중 큰 쪽이다.
 */
export async function renderCheckInQrPng(svg: SVGSVGElement, size: number = CHECKIN_QR_RENDER_SIZE_PX): Promise<Blob> {
  const moduleCount = svg.viewBox.baseVal.width;
  if (!(moduleCount > 0)) throw new Error("QR 코드를 만들지 못했어요");
  const layout = checkInQrLayout(moduleCount, size, size / MIN_MARGIN_DIVISOR);
  const qrSize = layout.moduleSize * moduleCount;

  // 큰 캔버스에서도 또렷하도록 그릴 크기로 맞춘 사본을 이미지로 읽는다.
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  copy.setAttribute("width", String(qrSize));
  copy.setAttribute("height", String(qrSize));
  copy.removeAttribute("style");
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)], { type: SVG_MIME_TYPE }));

  try {
    const image = await loadImage(url);
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("QR 이미지를 PNG로 만들지 못했어요");
    context.fillStyle = "#FFFFFF";
    context.fillRect(0, 0, size, size);
    context.imageSmoothingEnabled = false;
    context.drawImage(image, layout.margin, layout.margin, qrSize, qrSize);
    return await canvasToPng(canvas);
  } finally {
    URL.revokeObjectURL(url);
  }
}
