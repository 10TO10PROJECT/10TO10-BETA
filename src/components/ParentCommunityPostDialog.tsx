import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import ImageAttachStrip from "@/components/app/community/ImageAttachStrip";
import { Bell, GraduationCap, Loader2, MessageCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ParentCommunityPostDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

const boardOptions = [
  { value: "academy-admission", label: "학원·입시정보", icon: GraduationCap },
  { value: "life-parenting", label: "생활·육아", icon: Bell },
  { value: "free-talk", label: "자유수다", icon: MessageCircle },
];

const FIELD_LABEL_CLASS = "text-title-md font-semibold text-app-gray-900";
const FIELD_INPUT_CLASS =
  "rounded border-app-gray-200 px-3.5 text-title-md text-app-gray-900 placeholder:text-body-md placeholder:text-app-gray-400 focus-visible:border-app-gray-400";

const ParentCommunityPostDialog = ({
  open,
  onOpenChange,
  onSuccess,
}: ParentCommunityPostDialogProps) => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [board, setBoard] = useState("academy-admission");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [imageUrls, setImageUrls] = useState<string[]>([]);

  useEffect(() => {
    if (!open) return;
    setBoard("academy-admission");
    setTitle("");
    setBody("");
    setImageUrls([]);
  }, [open]);

  const handleSubmit = async () => {
    if (!title.trim()) {
      toast({ title: "오류", description: "제목을 입력해주세요", variant: "destructive" });
      return;
    }

    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) {
        throw new Error("로그인이 필요합니다");
      }

      const { error } = await supabase
        .from("feed_posts")
        .insert({
          academy_id: null,
          author_id: session.user.id,
          type: board,
          title: title.trim(),
          body: body.trim() || null,
          image_url: imageUrls.length > 0 ? JSON.stringify(imageUrls) : null,
          target_regions: [],
        });

      if (error) throw error;

      toast({ title: "게시 완료", description: "게시글이 등록되었습니다" });
      onOpenChange(false);
      onSuccess();
    } catch (error) {
      console.error("Error creating parent community post:", error);
      toast({ title: "오류", description: "게시글 등록에 실패했습니다", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-md gap-0 overflow-y-auto rounded-[20px] p-5 sm:rounded-[20px]">
        <DialogHeader className="flex h-9 justify-center space-y-0 text-center sm:text-center">
          <DialogTitle className="text-title-md font-semibold text-app-gray-900">게시글 작성</DialogTitle>
        </DialogHeader>

        <div className="space-y-5 pt-4">
          <div className="space-y-2">
            <p className={FIELD_LABEL_CLASS}>게시판 선택</p>
            <Select value={board} onValueChange={setBoard}>
              <SelectTrigger className="h-[52px] rounded border-app-gray-200 px-3.5 text-title-md text-app-gray-900">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {boardOptions.map((option) => {
                  const Icon = option.icon;
                  return (
                    <SelectItem key={option.value} value={option.value}>
                      <div className="flex items-center gap-2">
                        <Icon className="h-4 w-4 text-app-gray-600" />
                        <span>{option.label}</span>
                      </div>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <div className="flex items-end justify-between">
              <p className={FIELD_LABEL_CLASS}>제목</p>
              <p className="text-body-sm text-app-gray-400">{title.length}/50</p>
            </div>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="최대 50자"
              maxLength={50}
              className={`h-[52px] ${FIELD_INPUT_CLASS}`}
            />
          </div>

          <div className="space-y-2">
            <p className={FIELD_LABEL_CLASS}>내용</p>
            <Textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={"학원 · 육아에 관한 이야기를 자유롭게 나눠 보세요.\n(욕설·개인정보·광고는 자동 차단됩니다)"}
              rows={8}
              maxLength={2000}
              className={`resize-none py-3.5 leading-6 ${FIELD_INPUT_CLASS}`}
            />
          </div>

          <div>
            <p className="mb-2.5 text-body-md font-medium text-app-gray-700">
              이미지
              <span className="text-body-sm font-normal text-app-gray-400">{"  |  "}최대 5장</span>
            </p>
            <ImageAttachStrip
              values={imageUrls}
              onChange={setImageUrls}
              folder="parent-community-posts"
              maxImages={5}
            />
          </div>

          <Button size="lg" className="w-full" onClick={handleSubmit} disabled={loading || !title.trim()}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {loading ? "게시 중..." : "게시"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ParentCommunityPostDialog;
