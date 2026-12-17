import type { ReactElement } from "react";

import { useTranslator } from "~/lib/i18n";

interface Announcement {
  content: ReactElement;
}

// Add announcements as JSX elements here.
const ANNOUNCEMENTS: Announcement[] = [];

export function AnnouncementBar() {
  const { t } = useTranslator();
  if (ANNOUNCEMENTS.length === 0) return null;

  return (
    <div
      role="region"
      aria-label={t("header.announcement")}
      className="bg-on-surface px-margin py-2.5 text-center"
    >
      <ul role="list">
        {ANNOUNCEMENTS.map((announcement, index) => (
          <AnnouncementBarItem key={index} {...announcement} />
        ))}
      </ul>
    </div>
  );
}

function AnnouncementBarItem({ content }: Announcement) {
  return <li className="type-body-sm text-surface wrap-anywhere">{content}</li>;
}
