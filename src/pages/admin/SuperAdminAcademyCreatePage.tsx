import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useSuperAdmin } from "@/hooks/useSuperAdmin";
import AppHeader from "@/components/app/AppHeader";
import AppBottomBar from "@/components/app/AppBottomBar";
import { ACADEMY_SAVE_BUTTON_CLASS } from "@/components/app/academy-profile/AcademyFormParts";
import {
  ACADEMY_TABS_LIST_CLASS,
  ACADEMY_TABS_TRIGGER_CLASS,
} from "@/components/app/academy-profile/AcademyProfileParts";
import { BSuperAccessDenied, BSuperLoading } from "@/components/app/super/BSuperParts";
import {
  B_SUPER_TAB_CONTENT_CLASS,
  BSuperAddBar,
  BSuperClassDialog,
  BSuperClassList,
  BSuperProfileFields,
  BSuperTeacherDialog,
  BSuperTeacherList,
} from "@/components/app/super/BSuperAcademyFormParts";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import { loadNaverMapScript, geocodeAddress } from "@/utils/naverMap";
import { CLASS_SUBJECT_FILTER_ALL, filterClassesBySubject } from "@/lib/classSubjects";

interface Teacher {
  id: string;
  name: string;
  subject: string | null;
  bio: string | null;
  image_url: string | null;
}

interface CurriculumStep {
  title: string;
  description: string;
}

interface Class {
  id: string;
  name: string;
  subject: string | null;
  target_grade: string | null;
  schedule: string | null;
  fee: number | null;
  description: string | null;
  teacher_id: string | null;
  is_recruiting: boolean | null;
  curriculum?: CurriculumStep[];
}

const SuperAdminAcademyCreatePage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { isSuperAdmin, loading } = useSuperAdmin();
  const [saving, setSaving] = useState(false);
  const [createdAcademyId, setCreatedAcademyId] = useState<string | null>(null);

  // Profile state
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [address, setAddress] = useState("");
  const [description, setDescription] = useState("");
  const [profileImage, setProfileImage] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [targetRegions, setTargetRegions] = useState<string[]>([]);
  const [targetTags, setTargetTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState("");

  // Teachers & Classes state
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [classListSubjectFilter, setClassListSubjectFilter] = useState(CLASS_SUBJECT_FILTER_ALL);

  const filteredClasses = useMemo(
    () => filterClassesBySubject(classes, classListSubjectFilter),
    [classes, classListSubjectFilter]
  );

  // Dialog state
  const [isTeacherDialogOpen, setIsTeacherDialogOpen] = useState(false);
  const [isClassDialogOpen, setIsClassDialogOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [editingClass, setEditingClass] = useState<Class | null>(null);

  // Teacher form
  const [teacherName, setTeacherName] = useState("");
  const [teacherSubject, setTeacherSubject] = useState("");
  const [teacherBio, setTeacherBio] = useState("");
  const [teacherImage, setTeacherImage] = useState("");

  // Class form
  const [className, setClassName] = useState("");
  const [classCourseSubject, setClassCourseSubject] = useState("");
  const [classGrade, setClassGrade] = useState("");
  const [classSchedule, setClassSchedule] = useState("");
  const [classFee, setClassFee] = useState("");
  const [classDescription, setClassDescription] = useState("");
  const [classTeacherId, setClassTeacherId] = useState("");
  const [classCurriculum, setClassCurriculum] = useState<CurriculumStep[]>([]);

  const handleAddTag = () => {
    if (newTag.trim() && !tags.includes(newTag.trim())) {
      setTags([...tags, newTag.trim()]);
      setNewTag("");
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((tag) => tag !== tagToRemove));
  };

  const handleCreateAcademy = async () => {
    if (!name.trim() || !subject.trim()) {
      toast({ title: "오류", description: "학원명과 과목은 필수입니다.", variant: "destructive" });
      return;
    }

    setSaving(true);
    try {
      let latitude: number | null = null;
      let longitude: number | null = null;
      const trimmedAddress = address.trim();
      if (trimmedAddress) {
        const clientId = import.meta.env.VITE_NAVER_MAP_CLIENT_ID;
        if (clientId) {
          try {
            await loadNaverMapScript(clientId);
            const coords = await geocodeAddress(trimmedAddress);
            if (coords) {
              latitude = coords.lat;
              longitude = coords.lng;
            }
          } catch {
            // 지오코딩 실패 시 주소만 저장
          }
        }
      }

      const { data, error } = await supabase
        .from("academies")
        .insert({
          name: name.trim(),
          subject: subject.trim(),
          address: trimmedAddress || null,
          description: description.trim() || null,
          profile_image: profileImage || null,
          tags: tags,
          target_regions: targetRegions,
          target_tags: targetTags,
          owner_id: null,
          ...(latitude != null && longitude != null ? { latitude, longitude } : {}),
        })
        .select("id")
        .single();

      if (error) throw error;

      setCreatedAcademyId(data.id);

      // Insert teachers if any
      if (teachers.length > 0) {
        const teachersWithAcademy = teachers.map(t => ({
          academy_id: data.id,
          name: t.name,
          subject: t.subject,
          bio: t.bio,
          image_url: t.image_url,
        }));
        
        const { data: insertedTeachers, error: teacherError } = await supabase
          .from("teachers")
          .insert(teachersWithAcademy)
          .select("id, name");
        
        if (teacherError) throw teacherError;

        // Map old temp IDs to new real IDs for classes
        const teacherIdMap = new Map<string, string>();
        teachers.forEach((t, index) => {
          if (insertedTeachers && insertedTeachers[index]) {
            teacherIdMap.set(t.id, insertedTeachers[index].id);
          }
        });

        // Insert classes with mapped teacher IDs
        if (classes.length > 0) {
          const classesWithAcademy = classes.map(c => ({
            academy_id: data.id,
            name: c.name,
            subject: c.subject,
            target_grade: c.target_grade,
            schedule: c.schedule,
            fee: c.fee,
            description: c.description,
            teacher_id: c.teacher_id ? teacherIdMap.get(c.teacher_id) || null : null,
            is_recruiting: c.is_recruiting ?? true,
            curriculum: c.curriculum as any,
          }));
          
          const { error: classError } = await supabase
            .from("classes")
            .insert(classesWithAcademy);
          
          if (classError) throw classError;
        }
      } else if (classes.length > 0) {
        // Insert classes without teacher references
        const classesWithAcademy = classes.map(c => ({
          academy_id: data.id,
          name: c.name,
          subject: c.subject,
          target_grade: c.target_grade,
          schedule: c.schedule,
          fee: c.fee,
          description: c.description,
          teacher_id: null,
          is_recruiting: c.is_recruiting ?? true,
          curriculum: c.curriculum as any,
        }));
        
        const { error: classError } = await supabase
          .from("classes")
          .insert(classesWithAcademy);
        
        if (classError) throw classError;
      }

      toast({ title: "생성 완료", description: `${name.trim()} 학원이 생성되었습니다.` });
      navigate("/admin/super/academies");
    } catch (error) {
      console.error("Error creating academy:", error);
      toast({ title: "오류", description: "학원 생성에 실패했습니다.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  // Teacher CRUD (local state only until academy is created)
  const resetTeacherForm = () => {
    setTeacherName("");
    setTeacherSubject("");
    setTeacherBio("");
    setTeacherImage("");
    setEditingTeacher(null);
  };

  const openTeacherDialog = (teacher?: Teacher) => {
    if (teacher) {
      setEditingTeacher(teacher);
      setTeacherName(teacher.name);
      setTeacherSubject(teacher.subject || "");
      setTeacherBio(teacher.bio || "");
      setTeacherImage(teacher.image_url || "");
    } else {
      resetTeacherForm();
    }
    setIsTeacherDialogOpen(true);
  };

  const handleSaveTeacher = () => {
    if (!teacherName.trim()) {
      toast({ title: "오류", description: "강사 이름은 필수입니다.", variant: "destructive" });
      return;
    }

    if (editingTeacher) {
      setTeachers(prev => prev.map(t => 
        t.id === editingTeacher.id 
          ? { ...t, name: teacherName, subject: teacherSubject || null, bio: teacherBio || null, image_url: teacherImage || null }
          : t
      ));
    } else {
      const newTeacher: Teacher = {
        id: `temp-${Date.now()}`,
        name: teacherName,
        subject: teacherSubject || null,
        bio: teacherBio || null,
        image_url: teacherImage || null,
      };
      setTeachers(prev => [...prev, newTeacher]);
    }

    setIsTeacherDialogOpen(false);
    resetTeacherForm();
  };

  const handleDeleteTeacher = (id: string) => {
    setTeachers(prev => prev.filter(t => t.id !== id));
    // Also remove teacher reference from classes
    setClasses(prev => prev.map(c => 
      c.teacher_id === id ? { ...c, teacher_id: null } : c
    ));
  };

  // Class CRUD (local state only)
  const resetClassForm = () => {
    setClassName("");
    setClassCourseSubject("");
    setClassGrade("");
    setClassSchedule("");
    setClassFee("");
    setClassDescription("");
    setClassTeacherId("");
    setClassCurriculum([]);
    setEditingClass(null);
  };

  const openClassDialog = (cls?: Class) => {
    if (cls) {
      setEditingClass(cls);
      setClassName(cls.name);
      setClassCourseSubject(cls.subject || "");
      setClassGrade(cls.target_grade || "");
      setClassSchedule(cls.schedule || "");
      setClassFee(cls.fee?.toString() || "");
      setClassDescription(cls.description || "");
      setClassTeacherId(cls.teacher_id || "");
      setClassCurriculum(cls.curriculum || []);
    } else {
      resetClassForm();
    }
    setIsClassDialogOpen(true);
  };

  const handleSaveClass = () => {
    if (!className.trim()) {
      toast({ title: "오류", description: "강좌명은 필수입니다.", variant: "destructive" });
      return;
    }

    if (editingClass) {
      setClasses(prev => prev.map(c => 
        c.id === editingClass.id 
          ? {
              ...c,
              name: className,
              subject: classCourseSubject.trim() || null,
              target_grade: classGrade || null,
              schedule: classSchedule || null,
              fee: classFee ? parseInt(classFee) : null,
              description: classDescription || null,
              teacher_id: classTeacherId || null,
              curriculum: classCurriculum,
            }
          : c
      ));
    } else {
      const newClass: Class = {
        id: `temp-${Date.now()}`,
        name: className,
        subject: classCourseSubject.trim() || null,
        target_grade: classGrade || null,
        schedule: classSchedule || null,
        fee: classFee ? parseInt(classFee) : null,
        description: classDescription || null,
        teacher_id: classTeacherId || null,
        is_recruiting: true,
        curriculum: classCurriculum,
      };
      setClasses(prev => [...prev, newClass]);
    }

    setIsClassDialogOpen(false);
    resetClassForm();
  };

  const handleDeleteClass = (id: string) => {
    setClasses(prev => prev.filter(c => c.id !== id));
  };

  if (loading) {
    return <BSuperLoading />;
  }

  if (!isSuperAdmin) {
    return (
      <BSuperAccessDenied
        description="이 페이지는 슈퍼관리자만 접근할 수 있습니다."
        actionLabel="관리자 홈으로 돌아가기"
        onAction={() => navigate('/admin/home')}
      />
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-app-shell pb-28">
      <AppHeader
        title="새 학원 추가"
        onBack={() => navigate('/admin/super/academies')}
        divider={false}
        showLogo
      />

      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col">
        <Tabs defaultValue="profile" className="flex w-full flex-1 flex-col">
          <TabsList className={ACADEMY_TABS_LIST_CLASS}>
            <TabsTrigger value="profile" className={ACADEMY_TABS_TRIGGER_CLASS}>
              프로필
            </TabsTrigger>
            <TabsTrigger value="teachers" className={ACADEMY_TABS_TRIGGER_CLASS}>
              강사진
            </TabsTrigger>
            <TabsTrigger value="classes" className={ACADEMY_TABS_TRIGGER_CLASS}>
              개설 강좌
            </TabsTrigger>
          </TabsList>

          {/* Profile Tab */}
          <TabsContent value="profile" className={B_SUPER_TAB_CONTENT_CLASS}>
            <BSuperProfileFields
              profileImage={profileImage}
              onProfileImageChange={setProfileImage}
              name={name}
              onNameChange={setName}
              subject={subject}
              onSubjectChange={setSubject}
              address={address}
              onAddressChange={setAddress}
              description={description}
              onDescriptionChange={setDescription}
              tags={tags}
              newTag={newTag}
              onNewTagChange={setNewTag}
              onAddTag={handleAddTag}
              onRemoveTag={handleRemoveTag}
              targetRegions={targetRegions}
              onTargetRegionsChange={setTargetRegions}
              targetTags={targetTags}
              onTargetTagsChange={setTargetTags}
            />
          </TabsContent>

          {/* Teachers Tab */}
          <TabsContent value="teachers" className={B_SUPER_TAB_CONTENT_CLASS}>
            <BSuperAddBar>
              <BSuperTeacherDialog
                open={isTeacherDialogOpen}
                onOpenChange={setIsTeacherDialogOpen}
                onOpenNew={() => openTeacherDialog()}
                isEditing={!!editingTeacher}
                name={teacherName}
                onNameChange={setTeacherName}
                subject={teacherSubject}
                onSubjectChange={setTeacherSubject}
                bio={teacherBio}
                onBioChange={setTeacherBio}
                image={teacherImage}
                onImageChange={setTeacherImage}
                onSave={handleSaveTeacher}
              />
            </BSuperAddBar>

            <BSuperTeacherList
              teachers={teachers}
              emptyHint="학원 생성 후에도 추가할 수 있습니다"
              onEdit={openTeacherDialog}
              onDelete={handleDeleteTeacher}
            />
          </TabsContent>

          {/* Classes Tab */}
          <TabsContent value="classes" className={B_SUPER_TAB_CONTENT_CLASS}>
            <BSuperAddBar>
              <BSuperClassDialog
                open={isClassDialogOpen}
                onOpenChange={setIsClassDialogOpen}
                onOpenNew={() => openClassDialog()}
                isEditing={!!editingClass}
                name={className}
                onNameChange={setClassName}
                courseSubject={classCourseSubject}
                onCourseSubjectChange={setClassCourseSubject}
                grade={classGrade}
                onGradeChange={setClassGrade}
                schedule={classSchedule}
                onScheduleChange={setClassSchedule}
                fee={classFee}
                onFeeChange={setClassFee}
                teacherId={classTeacherId}
                onTeacherIdChange={setClassTeacherId}
                description={classDescription}
                onDescriptionChange={setClassDescription}
                curriculum={classCurriculum}
                onCurriculumChange={setClassCurriculum}
                teachers={teachers}
                onSave={handleSaveClass}
              />
            </BSuperAddBar>

            <BSuperClassList
              totalCount={classes.length}
              filteredClasses={filteredClasses}
              subjectFilter={classListSubjectFilter}
              onSubjectFilterChange={setClassListSubjectFilter}
              emptyHint="학원 생성 후에도 추가할 수 있습니다"
              onEdit={openClassDialog}
              onDelete={handleDeleteClass}
            />
          </TabsContent>
        </Tabs>
      </main>

      {/* Create Button */}
      <AppBottomBar className="px-4">
        <Button
          className={ACADEMY_SAVE_BUTTON_CLASS}
          onClick={handleCreateAcademy}
          disabled={saving || !name.trim() || !subject.trim()}
        >
          {saving && <Loader2 className="h-5 w-5 animate-spin" />}
          {saving ? "생성 중..." : "학원 생성하기"}
        </Button>
      </AppBottomBar>
    </div>
  );
};

export default SuperAdminAcademyCreatePage;
