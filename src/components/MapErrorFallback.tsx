import { Component, ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

/**
 * 지도 컴포넌트 동적 로드 실패 시 fallback UI를 보여주는 Error Boundary
 */
export class MapErrorFallback extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error("Map load failed:", error);
  }

  handleRetry = () => {
    this.setState({ hasError: false });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-48 w-full flex-col items-center justify-center rounded-lg bg-app-gray-50 px-6">
          <p className="text-center text-title-md text-app-gray-600">
            지도 로딩에 실패했습니다.
          </p>
          <Button className="mt-4" onClick={this.handleRetry}>
            <RefreshCw className="h-4 w-4" />
            새로고침
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}