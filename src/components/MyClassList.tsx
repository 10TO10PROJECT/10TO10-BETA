import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useRoutePrefix } from "@/hooks/useRoutePrefix";
import AppTag from "@/components/app/AppTag";
import EmptyState from "@/components/app/EmptyState";
import emptyClassImage from "@/assets/app/home/myclass-no.png";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { BookOpen, Trash2 } from "lucide-react";
import { toast } from "sonner";

interface EnrolledClass {
  id: string;
  class_id: string;
  child_id: string | null;
  created_at: string;
  class?: {
    id: string;
    name: string;
    schedule: string | null;
    target_grade: string | null;
    fee: number | null;
    is_recruiting: boolean | null;
    academy?: {
      id: string;
      name: string;
    };
  };
  child?: {
    id: string;
    name: string;
    grade: string | null;
  } | null;
}

// Color palette for different classes
const CLASS_COLORS = [
  "bg-blue-500",
  "bg-green-500",
  "bg-purple-500",
  "bg-orange-500",
  "bg-pink-500",
  "bg-cyan-500",
  "bg-yellow-500",
  "bg-red-500",
];

const MyClassList = () => {
  const navigate = useNavigate();
  const prefix = useRoutePrefix();
  const [enrollments, setEnrollments] = useState<EnrolledClass[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteDialog, setDeleteDialog] = useState<{
    isOpen: boolean;
    id: string | null;
    name: string;
  }>({ isOpen: false, id: null, name: "" });

  useEffect(() => {
    fetchEnrollments();
  }, []);

  const fetchEnrollments = async () => {
    try {
      setLoading(true);
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) {
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("class_enrollments")
        .select(`
          *,
          class:classes (
            id,
            name,
            schedule,
            target_grade,
            fee,
            is_recruiting,
            academy:academies (
              id,
              name
            )
          )
        `)
        .eq("user_id", session.user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setEnrollments((data as any) || []);
    } catch (error) {
      console.error("Error fetching enrollments:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (enrollmentId: string) => {
    try {
      const { error } = await supabase
        .from("class_enrollments")
        .delete()
        .eq("id", enrollmentId);

      if (error) throw error;

      setEnrollments((prev) => prev.filter((e) => e.id !== enrollmentId));
      toast.success("MY CLASS에서 삭제되었습니다");
    } catch (error) {
      console.error("Error removing enrollment:", error);
      toast.error("삭제에 실패했습니다");
    }
    setDeleteDialog({ isOpen: false, id: null, name: "" });
  };

  const getClassColor = (index: number) => {
    return CLASS_COLORS[index % CLASS_COLORS.length];
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-app-green2" />
      </div>
    );
  }

  if (enrollments.length === 0) {
    return (
      <EmptyState
        image={emptyClassImage}
        title="등록된 수업이 없어요"
        message="학원에서 듣고 싶은 수업을 찾아보세요."
        action={
          <button
            type="button"
            onClick={() => navigate(`${prefix}/explore`)}
            className="flex h-11 items-center rounded-lg border border-app-primary-dark/35 bg-app-mint px-10 text-title-md font-medium text-app-primary-dark"
          >
            학원 탐색하기
          </button>
        }
      />
    );
  }

  return (
    <>
      <div className="space-y-3">
        {enrollments.map((enrollment, index) => {
          const metaText = [
            enrollment.class?.schedule,
            enrollment.class?.target_grade,
            enrollment.class?.academy?.name || "학원",
          ].filter(Boolean).join(" · ");

          return (
            <div
              key={enrollment.id}
              className="flex min-h-[66px] items-center rounded-xl border border-app-gray-100 bg-white py-3 pl-4 pr-2"
            >
              <div
                className="flex min-w-0 flex-1 cursor-pointer items-center"
                onClick={() => enrollment.class?.academy?.id && navigate(`${prefix}/academy/${enrollment.class.academy.id}`)}
              >
                {/* Color indicator */}
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${getClassColor(index)}`}>
                  <BookOpen className="h-5 w-5 text-white" />
                </div>
                <div className="ml-3.5 min-w-0 flex-1">
                  <p className="truncate text-caption-md text-app-gray-500">{metaText}</p>
                  <div className="flex items-center gap-1.5">
                    <h4 className="truncate text-title-md font-medium text-app-gray-900">
                      {enrollment.class?.name || "강좌"}
                    </h4>
                    <AppTag tone="mint" className="shrink-0">등록됨</AppTag>
                  </div>
                </div>
              </div>

              <button
                onClick={() =>
                  setDeleteDialog({
                    isOpen: true,
                    id: enrollment.id,
                    name: enrollment.class?.name || "강좌",
                  })
                }
                className="flex h-10 w-10 shrink-0 items-center justify-center text-app-gray-400"
                title="삭제"
              >
                <Trash2 className="h-[18px] w-[18px]" />
              </button>
            </div>
          );
        })}
      </div>

      <AlertDialog
        open={deleteDialog.isOpen}
        onOpenChange={(open) =>
          !open && setDeleteDialog({ isOpen: false, id: null, name: "" })
        }
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>수업을 삭제할까요?</AlertDialogTitle>
            <AlertDialogDescription>
              "{deleteDialog.name}"을(를) MY CLASS에서 삭제합니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteDialog.id && handleRemove(deleteDialog.id)}
              className="bg-app-error-bg text-app-error"
            >
              삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default MyClassList;
