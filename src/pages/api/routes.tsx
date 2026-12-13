// 앱 백엔드 로그인 방식(`VITE_AUTH_PROVIDER=api`)에서 쓰는 학부모 화면 라우트.
// 화면과 API 는 앱(10TO10-FE)의 학부모 화면을 그대로 옮긴 것이다.
import { Navigate, Route } from "react-router-dom";
import { PARENT_HOME_PATH } from "@/lib/session";
import ApiParentGate from "./ApiParentGate";
import ApiHomePage from "./home/ApiHomePage";
import ApiResearchArticlePage from "./research/ApiResearchArticlePage";
import ApiResearchSeminarPage from "./research/ApiResearchSeminarPage";
import ApiExplorePage from "./explore/ApiExplorePage";
import ApiAcademyDetailPage from "./explore/ApiAcademyDetailPage";
import ApiChatConsultationPage from "./explore/ApiChatConsultationPage";
import ApiVisitReservationPage from "./explore/ApiVisitReservationPage";
import ApiSeminarDetailPage from "./seminar/ApiSeminarDetailPage";
import ApiSeminarApplyPage from "./seminar/ApiSeminarApplyPage";
import ApiMyReservationPage from "./seminar/ApiMyReservationPage";
import ApiReservationDetailPage from "./seminar/ApiReservationDetailPage";
import ApiEventPage from "./seminar/ApiEventPage";
import ApiEventDetailPage from "./seminar/ApiEventDetailPage";
import ApiChatPage from "./chat/ApiChatPage";
import ApiChatRoomPage from "./chat/ApiChatRoomPage";
import ApiChatFolderManagePage from "./chat/ApiChatFolderManagePage";
import ApiChatFolderCreatePage from "./chat/ApiChatFolderCreatePage";
import ApiChatRoomSelectPage from "./chat/ApiChatRoomSelectPage";
import ApiCommunityPage from "./community/ApiCommunityPage";
import ApiCommunityBoardPage from "./community/ApiCommunityBoardPage";
import ApiCommunityPostDetailPage from "./community/ApiCommunityPostDetailPage";
import ApiCommunitySearchPage from "./community/ApiCommunitySearchPage";
import ApiCommunityWritePage from "./community/ApiCommunityWritePage";
import ApiSchoolAddPage from "./community/ApiSchoolAddPage";
import ApiBlockedUsersPage from "./community/ApiBlockedUsersPage";
import ApiMyPage from "./my/ApiMyPage";
import ApiMyInfoPage from "./my/ApiMyInfoPage";
import ApiChildSchoolEditPage from "./my/ApiChildSchoolEditPage";
import ApiChildGradeEditPage from "./my/ApiChildGradeEditPage";
import ApiMyBookmarkedAcademiesPage from "./my/ApiMyBookmarkedAcademiesPage";
import ApiMySavedPostsPage from "./my/ApiMySavedPostsPage";
import ApiMyPostsPage from "./my/ApiMyPostsPage";
import ApiMyCommentedPostsPage from "./my/ApiMyCommentedPostsPage";
import ApiMyCouponsPage from "./my/ApiMyCouponsPage";
import ApiMySettingsPage from "./my/ApiMySettingsPage";
import ApiCustomerCenterPage from "./my/ApiCustomerCenterPage";
import ApiInquiryPage from "./my/ApiInquiryPage";
import ApiMyInquiryHistoryPage from "./my/ApiMyInquiryHistoryPage";
import ApiChildAddPage from "./my/ApiChildAddPage";
import ApiTimetablePage from "./timetable/ApiTimetablePage";
import ApiTimetableAddPage from "./timetable/ApiTimetableAddPage";
import ApiMyClassPage from "./timetable/ApiMyClassPage";
import ApiClassDetailPage from "./timetable/ApiClassDetailPage";


/** 로그인이 필요한 학부모 화면. `RequireAuth` 레이아웃 라우트 안에 넣는다. */
export const apiParentRoutes = (
  <Route element={<ApiParentGate />}>
    <Route path="/p/home" element={<ApiHomePage />} />
    <Route path="/p/feed/:articleId" element={<ApiResearchArticlePage />} />
    <Route path="/p/research-seminars/:kind/:id" element={<ApiResearchSeminarPage />} />

    <Route path="/p/explore" element={<ApiExplorePage />} />
    <Route path="/p/academy/:id" element={<ApiAcademyDetailPage />} />
    <Route path="/p/academy/:id/chat-consultation" element={<ApiChatConsultationPage />} />
    <Route path="/p/academy/:id/visit-reservation" element={<ApiVisitReservationPage />} />

    <Route path="/p/seminar/:id" element={<ApiSeminarDetailPage />} />
    <Route path="/p/seminar/:id/apply" element={<ApiSeminarApplyPage />} />
    <Route path="/p/my/reservations" element={<ApiMyReservationPage />} />
    <Route path="/p/my/reservations/:type/:id" element={<ApiReservationDetailPage />} />
    <Route path="/p/events" element={<ApiEventPage />} />
    <Route path="/p/events/:id" element={<ApiEventDetailPage />} />

    <Route path="/p/chats" element={<ApiChatPage />} />
    <Route path="/p/chats/folders" element={<ApiChatFolderManagePage />} />
    <Route path="/p/chats/folders/create" element={<ApiChatFolderCreatePage />} />
    <Route path="/p/chats/folders/create/select" element={<ApiChatRoomSelectPage />} />
    <Route path="/p/chats/:id" element={<ApiChatRoomPage />} />

    <Route path="/p/community" element={<ApiCommunityPage />} />
    <Route path="/p/community/board/:boardKey" element={<ApiCommunityBoardPage />} />
    <Route path="/p/community/post/:postId" element={<ApiCommunityPostDetailPage />} />
    <Route path="/p/community/search" element={<ApiCommunitySearchPage />} />
    <Route path="/p/community/write" element={<ApiCommunityWritePage />} />
    <Route path="/p/community/schools/add" element={<ApiSchoolAddPage />} />

    <Route path="/p/my" element={<ApiMyPage />} />
    <Route path="/p/my/profile" element={<ApiMyInfoPage />} />
    <Route path="/p/my/profile/child-school" element={<ApiChildSchoolEditPage />} />
    <Route path="/p/my/profile/child-grade" element={<ApiChildGradeEditPage />} />
    <Route path="/p/my/bookmarks" element={<ApiMyBookmarkedAcademiesPage />} />
    <Route path="/p/my/saved-posts" element={<ApiMySavedPostsPage />} />
    <Route path="/p/my/posts" element={<ApiMyPostsPage />} />
    <Route path="/p/my/commented-posts" element={<ApiMyCommentedPostsPage />} />
    <Route path="/p/my/blocked-users" element={<ApiBlockedUsersPage />} />
    <Route path="/p/coupons" element={<ApiMyCouponsPage />} />
    <Route path="/p/settings" element={<ApiMySettingsPage />} />
    <Route path="/p/customer-service" element={<ApiCustomerCenterPage />} />
    <Route path="/p/customer-service/inquiry" element={<ApiInquiryPage />} />
    <Route path="/p/customer-service/inquiries" element={<ApiMyInquiryHistoryPage />} />
    <Route path="/p/children/add" element={<ApiChildAddPage />} />

    <Route path="/p/my/classes" element={<ApiMyClassPage />} />
    <Route path="/p/my/classes/:id" element={<ApiClassDetailPage />} />
    <Route path="/p/timetable" element={<ApiTimetablePage />} />
    <Route path="/p/timetable/add" element={<ApiTimetableAddPage />} />

    {/* 앱처럼 학생 계정도 학부모 화면을 쓴다. 예전 주소는 홈으로 보낸다. */}
    <Route path="/s/*" element={<Navigate to={PARENT_HOME_PATH} replace />} />
    <Route path="/home" element={<Navigate to={PARENT_HOME_PATH} replace />} />
  </Route>
);
