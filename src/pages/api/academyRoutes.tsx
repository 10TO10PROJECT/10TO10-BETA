// 앱 백엔드 로그인 방식(`VITE_AUTH_PROVIDER=api`)에서 쓰는 학원 계정 화면 라우트.
// 화면과 API 는 앱(10TO10-FE)의 학원 화면(features/academy)을 그대로 옮긴 것이다.
import { Route } from "react-router-dom";
import ApiAcademyGate from "./academy/ApiAcademyGate";
import ApiAcademyHomePage from "./academy/home/ApiAcademyHomePage";
import ApiAcademyProfilePage from "./academy/profile/ApiAcademyProfilePage";
import ApiAcademyProfileEditPage from "./academy/profile/ApiAcademyProfileEditPage";
import ApiAcademyTeacherFormPage from "./academy/profile/ApiAcademyTeacherFormPage";
import ApiAcademyCourseFormPage from "./academy/profile/ApiAcademyCourseFormPage";
import ApiAcademyReservationPage from "./academy/reservation/ApiAcademyReservationPage";
import ApiAcademyReservationSettingPage from "./academy/reservation/ApiAcademyReservationSettingPage";
import ApiAcademyReservationTimeEditPage from "./academy/reservation/ApiAcademyReservationTimeEditPage";
import ApiAcademySeminarPage from "./academy/seminar/ApiAcademySeminarPage";
import ApiAcademySeminarFormPage from "./academy/seminar/ApiAcademySeminarFormPage";
import ApiAcademySurveyFormPage from "./academy/seminar/ApiAcademySurveyFormPage";
import ApiAcademyApplicantPage from "./academy/seminar/ApiAcademyApplicantPage";
import ApiAcademySurveyAnswerPage from "./academy/seminar/ApiAcademySurveyAnswerPage";
import ApiAcademyBenefitTemplatePage from "./academy/seminar/ApiAcademyBenefitTemplatePage";
import ApiAcademyCheckinCodePage from "./academy/seminar/ApiAcademyCheckinCodePage";
import ApiAcademyChatTabPage from "./academy/chat/ApiAcademyChatTabPage";
import ApiAcademyChatRoomPage from "./academy/chat/ApiAcademyChatRoomPage";
import ApiAcademyChatManagePage from "./academy/chat/ApiAcademyChatManagePage";
import ApiAcademyCommunityPage from "./academy/community/ApiAcademyCommunityPage";
import ApiAcademyNewsDetailPage from "./academy/community/ApiAcademyNewsDetailPage";
import ApiAcademyNewsWritePage from "./academy/community/ApiAcademyNewsWritePage";
import ApiAcademyMyPage from "./academy/my/ApiAcademyMyPage";
import ApiAcademyMyInfoPage from "./academy/my/ApiAcademyMyInfoPage";
import ApiAcademyContactEditPage from "./academy/my/ApiAcademyContactEditPage";
import ApiAcademyBranchManagePage from "./academy/my/ApiAcademyBranchManagePage";
import ApiAcademyEnrollmentPage from "./academy/my/ApiAcademyEnrollmentPage";
import ApiAcademySettingsPage from "./academy/my/ApiAcademySettingsPage";
import ApiAcademyWithdrawPage from "./academy/my/ApiAcademyWithdrawPage";
import ApiAcademyNotificationsPage from "./academy/my/ApiAcademyNotificationsPage";
import ApiAcademyOnboardingChoicePage from "./academy/onboarding/ApiAcademyOnboardingChoicePage";
import ApiAcademyJoinCodePage from "./academy/onboarding/ApiAcademyJoinCodePage";
import ApiAcademyInfoPage from "./academy/onboarding/ApiAcademyInfoPage";
import ApiAcademyDocumentAttachPage from "./academy/onboarding/ApiAcademyDocumentAttachPage";
import ApiAcademyOnboardingCompletePage from "./academy/onboarding/ApiAcademyOnboardingCompletePage";
import ApiAcademyNotReadyPage from "./academy/onboarding/ApiAcademyNotReadyPage";

/** 로그인이 필요한 학원 화면. `RequireAuth` 레이아웃 라우트 안에 넣는다. */
export const apiAcademyRoutes = (
  <>
    {/* 학원 등록·참여와 승인 대기 안내: 로그인만 돼 있으면 들어온다. */}
    <Route path="/academy/onboarding" element={<ApiAcademyOnboardingChoicePage />} />
    <Route path="/academy/onboarding/join-code" element={<ApiAcademyJoinCodePage />} />
    <Route path="/academy/onboarding/info" element={<ApiAcademyInfoPage />} />
    <Route path="/academy/onboarding/documents" element={<ApiAcademyDocumentAttachPage />} />
    <Route path="/academy/onboarding/complete" element={<ApiAcademyOnboardingCompletePage />} />
    <Route path="/academy/not-ready" element={<ApiAcademyNotReadyPage />} />

    {/* 학원 운영 화면: 승인된 학원 계정만 들어온다. */}
    <Route element={<ApiAcademyGate />}>
      <Route path="/admin/home" element={<ApiAcademyHomePage />} />
      <Route path="/admin/notifications" element={<ApiAcademyNotificationsPage />} />

      <Route path="/admin/profile" element={<ApiAcademyProfilePage />} />
      <Route path="/admin/profile/edit" element={<ApiAcademyProfileEditPage />} />
      <Route path="/admin/profile/teachers/new" element={<ApiAcademyTeacherFormPage />} />
      <Route path="/admin/profile/teachers/:teacherId/edit" element={<ApiAcademyTeacherFormPage />} />
      <Route path="/admin/profile/courses/new" element={<ApiAcademyCourseFormPage />} />
      <Route path="/admin/profile/courses/:courseId/edit" element={<ApiAcademyCourseFormPage />} />

      <Route path="/admin/reservations" element={<ApiAcademyReservationPage />} />
      <Route path="/admin/reservations/settings" element={<ApiAcademyReservationSettingPage />} />
      <Route path="/admin/reservations/settings/time" element={<ApiAcademyReservationTimeEditPage />} />

      <Route path="/admin/seminars" element={<ApiAcademySeminarPage />} />
      <Route path="/admin/seminars/new" element={<ApiAcademySeminarFormPage />} />
      <Route path="/admin/seminars/:seminarId/edit" element={<ApiAcademySeminarFormPage />} />
      <Route path="/admin/seminars/:seminarId/survey" element={<ApiAcademySurveyFormPage />} />
      <Route path="/admin/seminars/:seminarId/applicants" element={<ApiAcademyApplicantPage />} />
      <Route path="/admin/seminars/:seminarId/applicants/:applicationId" element={<ApiAcademySurveyAnswerPage />} />
      <Route path="/admin/seminars/:seminarId/benefits" element={<ApiAcademyBenefitTemplatePage />} />
      <Route path="/admin/seminars/:seminarId/checkin" element={<ApiAcademyCheckinCodePage />} />

      <Route path="/admin/chats" element={<ApiAcademyChatTabPage />} />
      <Route path="/admin/chats/:id" element={<ApiAcademyChatRoomPage />} />
      <Route path="/admin/chat-management" element={<ApiAcademyChatManagePage />} />

      <Route path="/admin/community" element={<ApiAcademyCommunityPage />} />
      <Route path="/admin/community/news/:postId" element={<ApiAcademyNewsDetailPage />} />
      <Route path="/admin/community/write" element={<ApiAcademyNewsWritePage />} />

      <Route path="/admin/my" element={<ApiAcademyMyPage />} />
      <Route path="/admin/my/info" element={<ApiAcademyMyInfoPage />} />
      <Route path="/admin/my/contact" element={<ApiAcademyContactEditPage />} />
      <Route path="/admin/my/branches" element={<ApiAcademyBranchManagePage />} />
      <Route path="/admin/my/enrollments" element={<ApiAcademyEnrollmentPage />} />
      <Route path="/admin/settings" element={<ApiAcademySettingsPage />} />
      <Route path="/admin/my/withdraw" element={<ApiAcademyWithdrawPage />} />
    </Route>
  </>
);
