// The standard card layout: what <NotificationList> renders when given no render function.
// Also the reference composition for anyone building their own card from the parts.
import type { NotificationId } from "../api";
import {
  Notification,
  NotificationAvatar,
  NotificationDescription,
  NotificationDismiss,
  NotificationExpanded,
  NotificationQuickAction,
  NotificationSummary,
  NotificationTime,
  NotificationTitle,
  NotificationToggle,
} from "./notification";

/** The standard card, used when <NotificationList> gets no render function. */
export function DefaultNotification({ id }: { id: NotificationId }) {
  return (
    <Notification id={id}>
      <NotificationAvatar />
      <div data-nc-part="body">
        <NotificationSummary>
          <span data-nc-part="heading">
            <NotificationTitle />
            <NotificationTime />
          </span>
          <NotificationDescription />
        </NotificationSummary>
        {/* DOM order = visual order for Tab: card → quick action → chevron → X (top right) → expanded actions. */}
        <div data-nc-part="side">
          <NotificationQuickAction />
          <NotificationToggle />
        </div>
        <NotificationDismiss />
        <NotificationExpanded />
      </div>
    </Notification>
  );
}
