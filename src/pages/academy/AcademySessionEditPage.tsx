import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";

import SessionBenefitSelector from "@/components/academy/SessionBenefitSelector";
import AppHeader from "@/components/app/AppHeader";
import SessionInfoFields from "@/components/app/academy-seminar/SessionInfoFields";
import {
  AcademyLoading,
  AcademySaveBar,
  AcademySectionDivider,
} from "@/components/app/academy-seminar/AcademyUi";
import { supabase } from "@/integrations/supabase/client";
import {
  BENEFIT_TYPE_OPTIONS,
  createDefaultBenefit,
  fetchAcademySessionById,
  fetchSeminarBenefits,
  parseSessionLocation,
  resolveAdminAcademyId,
  updateAcademySession,
  validateSessionBenefits,
  type BenefitType,
  type SessionBenefitInput,
} from "@/lib/academySession";
import { logError } from "@/lib/errorLogger";

const isBenefitType = (value: string | null): value is BenefitType =>
  BENEFIT_TYPE_OPTIONS.some((option) => option.id === value);

const AcademySessionEditPage = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [hour, setHour] = useState("14");
  const [minute, setMinute] = useState("00");
  const [locationName, setLocationName] = useState("");
  const [locationAddress, setLocationAddress] = useState("");
  const [capacity, setCapacity] = useState("30");
  const [checkInCode, setCheckInCode] = useState<string | null>(null);

  const [benefits, setBenefits] = useState<SessionBenefitInput[]>([
    createDefaultBenefit("first_month_discount"),
  ]);
  const [validDays, setValidDays] = useState("30");
  const [usageCondition, setUsageCondition] = useState("");

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!sessionId) {
      navigate("/admin/sessions", { replace: true });
      return;
    }

    const load = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) {
          navigate("/auth?role=admin&mode=email", { replace: true });
          return;
        }

        const id = await resolveAdminAcademyId(session.user.id);
        if (!id) {
          toast.error("학원 정보를 찾을 수 없습니다.");
          navigate("/admin/home", { replace: true });
          return;
        }

        const existing = await fetchAcademySessionById(sessionId, id);
        if (!existing) {
          toast.error("설명회를 찾을 수 없습니다.");
          navigate("/admin/sessions", { replace: true });
          return;
        }

        setTitle(existing.title);
        setCapacity(String(existing.capacity ?? 30));
        setCheckInCode(existing.check_in_code);

        const sessionDate = new Date(existing.date);
        setDate(sessionDate.toISOString().slice(0, 10));
        setHour(String(sessionDate.getHours()).padStart(2, "0"));
        setMinute(String(sessionDate.getMinutes()).padStart(2, "0"));

        const location = parseSessionLocation(existing.location);
        setLocationName(location.name);
        setLocationAddress(location.address);
        setValidDays(String(existing.coupon_valid_days ?? 30));
        setUsageCondition(existing.coupon_usage_condition ?? "");

        const storedBenefits = await fetchSeminarBenefits(sessionId);
        if (storedBenefits.length > 0) {
          setBenefits(
            storedBenefits.map((benefit) => ({
              benefitType: benefit.benefitType,
              benefitLabel: benefit.benefitLabel,
              discountValue: benefit.discountValue,
            })),
          );
        } else {
          const type = isBenefitType(existing.coupon_benefit_type)
            ? existing.coupon_benefit_type
            : "custom";
          setBenefits([
            {
              benefitType: type,
              benefitLabel: existing.coupon_benefit_label ?? "",
              discountValue: existing.coupon_discount_value ?? "",
            },
          ]);
        }
      } catch (error) {
        logError("fetch-academy-session-edit", error);
        toast.error("설명회 정보를 불러올 수 없습니다.");
        navigate("/admin/sessions", { replace: true });
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [navigate, sessionId]);

  const validate = () => {
    const nextErrors: Record<string, string> = {
      ...validateSessionBenefits(benefits),
    };
    if (!title.trim()) nextErrors.title = "제목을 입력해주세요.";
    if (!date) nextErrors.date = "일시를 선택해주세요.";
    if (!locationName.trim()) nextErrors.locationName = "장소를 입력해주세요.";

    const days = parseInt(validDays, 10);
    if (Number.isNaN(days) || days < 7 || days > 90) {
      nextErrors.validDays = "유효기간은 7~90일입니다.";
    }

    const attendees = parseInt(capacity, 10);
    if (Number.isNaN(attendees) || attendees < 1) {
      nextErrors.capacity = "예상 인원을 입력해주세요.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!sessionId || !validate()) return;

    const dateTime = new Date(`${date}T${hour}:${minute}`);
    if (dateTime.getTime() < Date.now()) {
      const proceed = window.confirm("과거 일시입니다. 그래도 저장하시겠습니까?");
      if (!proceed) return;
    }

    setSubmitting(true);
    try {
      await updateAcademySession({
        sessionId,
        title,
        dateTime: dateTime.toISOString(),
        locationName,
        locationAddress,
        capacity: parseInt(capacity, 10),
        benefits,
        validDays: parseInt(validDays, 10),
        usageCondition,
      });

      toast.success("설명회가 수정되었습니다.");
      navigate(`/admin/sessions/${sessionId}`, { replace: true });
    } catch (error) {
      logError("update-academy-session", error);
      toast.error("설명회 수정에 실패했습니다.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-app-shell flex items-center justify-center">
        <AcademyLoading />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-app-shell pb-32">
      <AppHeader title="설명회 수정" onBack={() => navigate(`/admin/sessions/${sessionId}`)} />

      <main className="max-w-lg mx-auto">
        <div className="px-5 pb-5 pt-5">
          {checkInCode && (
            <p className="mb-[18px] text-[12px] leading-[18px] text-app-gray-500">세션 코드: {checkInCode}</p>
          )}

          <SessionInfoFields
            title={title}
            onTitleChange={setTitle}
            date={date}
            onDateChange={setDate}
            hour={hour}
            onHourChange={setHour}
            minute={minute}
            onMinuteChange={setMinute}
            locationName={locationName}
            onLocationNameChange={setLocationName}
            locationAddress={locationAddress}
            onLocationAddressChange={setLocationAddress}
            capacity={capacity}
            onCapacityChange={setCapacity}
            errors={errors}
          />
        </div>

        <AcademySectionDivider />

        <div className="px-5 pb-6 pt-5">
          <SessionBenefitSelector
            benefits={benefits}
            onChange={setBenefits}
            validDays={validDays}
            onValidDaysChange={setValidDays}
            usageCondition={usageCondition}
            onUsageConditionChange={setUsageCondition}
            errors={errors}
          />
        </div>
      </main>

      <AcademySaveBar onClick={handleSubmit} disabled={submitting}>
        {submitting ? "수정 중..." : "수정하기"}
      </AcademySaveBar>
    </div>
  );
};

export default AcademySessionEditPage;
