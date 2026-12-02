import { useEffect, useState } from "react";
import mainLogoImage from "@/assets/app/common/mainlogo.png";

interface SplashScreenProps {
  onComplete: () => void;
}

const SplashScreen = ({ onComplete }: SplashScreenProps) => {
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => {
      setFadeOut(true);
    }, 1500);

    const completeTimer = setTimeout(() => {
      onComplete();
    }, 2000);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(completeTimer);
    };
  }, [onComplete]);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-app-main transition-opacity duration-500 ${
        fadeOut ? "opacity-0" : "opacity-100"
      }`}
    >
      <div className="animate-scale-in flex flex-col items-center">
        <img
          src={mainLogoImage}
          alt="10to10 로고"
          className="h-[200px] w-[200px] rounded-[40px] object-cover"
        />
        <div className="text-headline-main font-bold text-white">10to10</div>
        <p className="mt-2 text-body-md text-white/80">우리 동네 학원 탐색 플랫폼</p>
      </div>
    </div>
  );
};

export default SplashScreen;
