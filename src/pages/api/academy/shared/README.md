# 학원 공용 부품 (`src/pages/api/academy/shared`)

APP `features/academy/presentation/{theme,widgets}` · `seminar/widgets/academy_{action_sheet,sheet_frame}.dart` 의 웹 대응.
전부 `import { ... } from "@/pages/api/academy/shared"` 로 가져온다. **이 폴더는 고치지 않는다**(부족하면 보고).

## 화면 뼈대 (하위 화면 예)

```tsx
const { overlays, showAcademyDeleteConfirm } = useAcademyOverlays();
const branch = useAcademyBranchSelection();            // 화면마다 따로 갖는 지점 선택 (APP mixin)
const [isOpen, setIsOpen] = useState(false);
const listQuery = useQuery({ queryKey: [...academyKeys.all, "seminars", branch.branchId], queryFn, enabled: branch.branchReady });

<AcademyPageFrame onClick={() => setIsOpen(false)}>      {/* 탭 루트는 className="pb-28" + <AdminBottomNavigation /> */}
  <AcademyPageHeader title="설명회" height={49} trailing={<AcademyHeaderIconButton label="등록" icon={<Plus size={24} />} onTap={...} />} />
  {!branch.branchReady ? <AcademyLoadingView /> : (
    <div className="px-5 pb-6 pt-4">
      <AcademyBranchSelectorSection selected={branch.selectedBranchLabel} branches={branch.branchLabels}
        canSwitch={branch.canSwitchBranch} isOpen={isOpen}
        onToggle={() => setIsOpen(branch.canSwitchBranch && !isOpen)}
        onSelect={(label) => { branch.selectBranchLabel(label); setIsOpen(false); }}>
        <AcademyInlineAsync query={listQuery} errorMessage="설명회 목록을 불러오지 못했어요.">{(list) => ...}</AcademyInlineAsync>
      </AcademyBranchSelectorSection>
    </div>
  )}
  {overlays}
</AcademyPageFrame>
```

## 웹에서 달라지는 규칙

- 색 인자는 hex 문자열(`AcademyPalette.x`, `AppColors.x`), 글자 스타일 인자는 `acaText(size, weight, color)` 가 돌려주는 style 객체.
  직접 마크업할 때는 Tailwind `app-*` 클래스를 쓴다(대응 이름은 `tokens.ts` 주석).
- `onTap`/`isSelected` 등 prop 이름은 Dart 그대로. `TextEditingController` 는 `value` + `onChange(value)`,
  `keyboardType` 은 `inputMode`, `inputFormatters` 는 `onChange` 안에서 걸러 넣는다. `IconData` 는 lucide 아이콘 노드, 에셋 경로는 import 한 PNG 주소.
- 명령형 `show…()` 는 `useAcademyOverlays()` 가 돌려주는 같은 이름 함수. 화면에 `{overlays}` 를 한 번 그려 둔다.
- Riverpod `AsyncValue` → react-query 결과(`UseQueryResult`). `ref.invalidate(provider)` → `queryClient.invalidateQueries({ queryKey })`.
- 다이얼로그·시트는 하단 탭(z-60) 위(z-70)에 뜬다. 드롭다운을 "화면 아무 곳이나 눌러 닫기"는 `AcademyPageFrame onClick` (선택기·드롭다운은 전파를 막아 둠).

## 대응표

| APP (Dart) | 웹 | 파일 | 주요 props / 비고 |
|---|---|---|---|
| `AcademyPalette` | `AcademyPalette` | tokens.ts | 같은 키의 hex. 주석에 `app-*` 클래스 이름 |
| `AppColors.*`(자주 쓰는 것) | `AppColors` | tokens.ts | white·main·green2·mint·error·gray50~900 hex |
| `AcademyAvatarColors` | `AcademyAvatarColors` | tokens.ts | `.mint/.pink/.blue/.purple` → `{ background, foreground }` |
| `acaText(size, weight, color, {height})` | `acaText(size, weight, color, { height })` | tokens.ts | style 객체. weight 400~700, height 는 배율 |
| `AppTextStyles.letterSpacingFor` | `letterSpacingFor` | tokens.ts | |
| `AcademyDashedBorder` | `AcademyDashedBorder` | AcademyDashedBorder.tsx | `color, radius, strokeWidth?, dashLength?, gapLength?` |
| `AcademyTintedIcon` | `AcademyTintedIcon` | AcademyDashedBorder.tsx | `asset, size, color?`(없으면 currentColor) |
| `Scaffold`(화면 틀) | `AcademyPageFrame` | AcademyPageFrame.tsx | `className?, onClick?` 세로 flex · 최소 화면 높이 |
| `AcademyFillScrollView` | `AcademyFillScrollView` | AcademyPageFrame.tsx | 남은 높이를 채우는 flex 영역 |
| `AcademyPageHeader` | `AcademyPageHeader` | AcademyPageHeader.tsx | `title, trailing?, backEnabled?, height?(48), onBack?` (sticky) |
| `AcademyHeaderIconButton` | `AcademyHeaderIconButton` | AcademyPageHeader.tsx | `icon(노드), onTap, label` |
| `AcademyTitleBar` | `AcademyTitleBar` | AcademyTitleBar.tsx | `title, sideWidth?, backAlignment?("center"/"centerLeft"/"centerRight"), titleGap?, trailing?, onBack?` |
| `AcademyStatusPill` | `AcademyStatusPill` | AcademyStatusPill.tsx | `label, background, textStyle, maxWidth?` |
| `AcademyFilterChip` | `AcademyFilterChip` | AcademyFilterChip.tsx | `label, isSelected, onTap` |
| `AcademyUnreadSegmentFilter` | `AcademyUnreadSegmentFilter` | AcademyUnreadSegmentFilter.tsx | `unreadLabel, unreadOnly, onChanged, className`(= padding) |
| `AppLoadingView` | `AcademyLoadingView` | AcademyInlineAsync.tsx | `className?` |
| `ErrorRetryView` | `AcademyErrorRetryView` | AcademyInlineAsync.tsx | `message, onRetry?` |
| `asyncValue.whenKeepingData(...)` | `<AcademyAsync query error loading?>{(v) => …}</AcademyAsync>` | AcademyInlineAsync.tsx | 값이 있으면 재조회·오류 중에도 값 유지 |
| `asyncValue.whenInline(...)` | `<AcademyInlineAsync query errorMessage onRetry?>{(v) => …}</AcademyInlineAsync>` | AcademyInlineAsync.tsx | 로딩·오류에 위아래 40px |
| `runListAction(...)` | `const runListAction = useRunListAction()` | AcademyListAction.ts | `{ listQueryKey, request, successMessage, shouldWaitRefresh? }` 토스트 + 목록 무효화 |
| `AcademyDayTimeRow` | `AcademyDayTimeRow`(interface, 불변) | AcademyDayTimeRow.ts | `{ days: ReadonlySet<string>, startTime, endTime }` |
| `AcademyDayTimeRow.group` | `groupAcademyDayTimeRows(schedules)` | AcademyDayTimeRow.ts | 입력은 `{ dayOfWeek, startTime, endTime }` |
| `row.setTime(time, isStart:)` | `withAcademyDayTimeRowTime(row, time, { isStart })` | AcademyDayTimeRow.ts | 새 줄을 돌려준다 |
| (요일 토글) | `toggleAcademyDay(days, day)` | AcademyDayTimeRow.ts | 새 Set |
| `isKnownAcademyDay` | `isKnownAcademyDay` | AcademyDayTimeRow.ts | |
| `formatHourMinute` / `parseHourMinute` | 같은 이름 | AcademyDayTimeRow.ts | `HourMinute { hour, minute }` |
| `showAcademyTimePicker(context, current, fallbackHour:)` | `showAcademyTimePicker(current, { fallbackHour })` | academyOverlays.tsx | `Promise<string \| null>` (휠 선택 시트) |
| `AcademyDayCircle` | `AcademyDayCircle` | formDayTime.tsx | `label, isSelected, onTap` |
| `AcademyMintDayCircle` | `AcademyMintDayCircle` | formDayTime.tsx | `+ size?, disabled?` |
| `AcademyTimeField` | `AcademyTimeField` | formDayTime.tsx | `label, value, onTap?, borderColor?, valueStyle?` |
| `AcademyDayTimeBox` | `AcademyDayTimeBox` | formDayTime.tsx | `selectedDays, startTime, endTime, onToggleDay, onDelete?, onPickStart?, onPickEnd?` |
| `AcademyMintDayRow` | `AcademyMintDayRow` | formDayTime.tsx | `isSelected(day), onToggle(day), isDisabled?(day)` |
| `AcademyTimeRangeRow` | `AcademyTimeRangeRow` | formDayTime.tsx | `startTime, endTime, onPickStart, onPickEnd, onDelete?` |
| `AcademyFormSection` | `AcademyFormSection` | formFields.tsx | `title, gap?(10), children` |
| `AcademyFieldBox` | `AcademyFieldBox` | formFields.tsx | `height?(46), horizontalPadding?(14), alignment?, onTap?, borderColor?` |
| `AcademyFieldBox.compact` | `AcademyFieldBoxCompact` | formFields.tsx | `onTap?, borderColor?` |
| `AcademyDashedButton` | `AcademyDashedButton` | formFields.tsx | `label, onTap, icon?, height?, foreground?, borderColor?, dashLength?, gapLength?, iconSize?, fontWeight?, fontSize?` |
| `AcademySaveBar` | `AcademySaveBar` | formFields.tsx | `label, onTap, enabled?` (sticky bottom, 화면 틀 마지막에 둔다) |
| `academyBorderlessDecoration` | `ACADEMY_BORDERLESS_INPUT_CLASS` | formFields.tsx | input/textarea className |
| `AcademySmallChip` | `AcademySmallChip` | formFields.tsx | `label, labelStyle, color, borderColor?, onTap` |
| `AcademyFormChip` | `AcademyFormChip` | formFields.tsx | `label, isSelected, onTap, selectedBorderColor?, selectedLabelColor?` |
| `AcademyActionChip` | `AcademyActionChip` | formFields.tsx | `label, onTap` |
| `AcademyTextBox` | `AcademyTextBox` | formFields.tsx | `value, onChange, hintText, inputMode?, maxLength?, id?` |
| `AcademyCompactInput` | `AcademyCompactInput` | formFields.tsx | `value, onChange, hintText, maxLines?(1, null=자동 늘어남), minLines?, height?, inputMode?, maxLength?` |
| `showAcademyDeleteConfirm` | `showAcademyDeleteConfirm({ title, message, confirmLabel? })` | academyOverlays.tsx | `Promise<boolean>` |
| `showAcademyDiscardConfirm` | `showAcademyDiscardConfirm()` | academyOverlays.tsx | `Promise<boolean>` |
| `showAcademyTextInputDialog` | `showAcademyTextInputDialog({ title, hint, confirmLabel? })` | academyOverlays.tsx | `Promise<string \| null>` |
| `showAcademyActionSheet` | `showAcademyActionSheet({ title, items })` | academyOverlays.tsx | |
| `AppConfirmDialog`(학원 규격) | `AcademyConfirmDialog` | academyDialogs.tsx | 선언형으로 쓸 때: `open, title, message, confirmLabel, onClose(confirmed)` |
| (텍스트 입력 다이얼로그) | `AcademyTextInputDialog` | academyDialogs.tsx | `open, title, hint, confirmLabel, onClose(value \| null)` |
| `AcademySheetFrame` + `showModalBottomSheet` | `AcademySheetFrame` | AcademySheetFrame.tsx | `open, onOpenChange, label, className?`(좌우 여백·최대 높이), children |
| `AcademyActionItem` | `AcademyActionItem` | AcademyActionSheet.tsx | `{ asset?, icon?, label, isDestructive?, onTap? }` |
| `AcademyActionSheet` | `AcademyActionSheet` | AcademyActionSheet.tsx | 선언형: `open, onOpenChange, title, items` |
| `AcademyBranchSelector` | `AcademyBranchSelector` | branch.tsx | `label, canSwitch, isOpen, onTap` |
| `AcademyBranchDropdownList` | `AcademyBranchDropdownList` | branch.tsx | `branches, selected, onSelect` |
| `AcademyBranchSelectorSection` | `AcademyBranchSelectorSection` | branch.tsx | `selected, branches, canSwitch, isOpen, onToggle, onSelect, children` |
| `AcademyDropdownItem`(home) | `AcademyDropdownItem` | branch.tsx | `label, isSelected, onTap` |
| `AcademyBranchSelection` mixin | `useAcademyBranchSelection({ initialBranchId?, sync? })` | academySession.tsx | `branchId, setBranchId, branchReady, branchLabels, selectedBranchLabel, canSwitchBranch, branchIdForLabel, selectBranchLabel, home, homeQuery` |
| `academyHomeProvider` | `useAcademyHome()` / `academyKeys.home` / `useInvalidateAcademyHome()` | academySession.tsx | 한 번 받으면 무효화할 때까지 유지 |
| `academyBranchesProvider` · `academyBranchRegionsProvider` | `useAcademyBranches()` · `useAcademyBranchRegions()` | academySession.tsx | 화면을 열 때마다 새로 조회 |
| `AcademyHomeUser.isTeacher/roleLabel`, `home.menus` | `useAcademyPermissions()` / `academyPermissions(home)` | academySession.tsx | `role, roleLabel, isCeo, isMaster, isTeacher, menus, hasOrganization, isVerified` |
| (홈의 현재 지점) | `useAcademyBranch()` | academySession.tsx | 서버에 저장된 현재 지점 `{ branchId, branch, organization, label }` |

그 밖의 export: `academyDefaultBranchId`, `academyBranchLabel(s)`, `academySelectedBranchLabel`, `academyBranchIdForLabel`,
`canSwitchAcademyBranch`(순수 함수), `ACADEMY_AUTO_DISPOSE_QUERY_OPTIONS`(APP autoDispose provider 에 해당하는 쿼리 옵션),
`ACADEMY_OVERLAY_Z_CLASS`, `ACADEMY_BARRIER_CLASS`.

## API·모델 (`@/lib/api/academyHome`)

`fetchAcademyHome`, `switchAcademyBranch`, `fetchAcademyBranches`, `fetchAcademyBranchRegions`, `updateAcademyBranchRegion`,
타입 `AcademyHome`·`AcademyHomeUser`·`AcademyOrganization`·`AcademyBranch`·`AcademyBranchOption`·`AcademyHomeMenus`·`AcademyBranchInfo`·`AcademyBranchRegion`·`AcademyRegion`,
`isAcademyTeacher`, `academyRoleLabel`, `isAcademyBranchActive`.
`academy_value_labels.dart` 는 `@/lib/api/academyValueLabels`(academyHome 에서도 다시 내보냄): `weekdayLabels/Codes/FullNames`, `academyDayLabels`,
`academyDayCode/Label`, `academyGradeGroups`, `academyGradeCodesFromGroups`, `academyGradeGroupsFromCodes`, `academyGradeCodesPreserving`,
`academyCourseTargets`, `academyCourseTargetCode/Label`, `academyCourseStatusCode/Label`, `academySubjectLabel`, `academyTuitionFeeLabel`.
