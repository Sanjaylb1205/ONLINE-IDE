import React from 'react';
import { Section, ToggleRow, SelectRow } from './SharedComponents';

const SharingSettings = ({ settings, onChange, isDarkMode }) => (
  <div className="space-y-6">
    <Section title="Project Sharing & Defaults" description="Set standard access levels and permissions for new files and projects." isDarkMode={isDarkMode}>
      <SelectRow 
        title="Default Project Visibility" 
        description="Initial visibility setting when creating or saving new code files."
        value={settings.defaultProjectVisibility || "Private"}
        options={["Private", "Unlisted", "Public"]}
        onChange={(v) => onChange('defaultProjectVisibility', v)}
        isDarkMode={isDarkMode}
      />
      <SelectRow 
        title="Default Share Permissions" 
        description="The default role assigned to collaborators accessing your share links."
        value={settings.defaultSharePermissions || "View Only"}
        options={["View Only", "Can Comment", "Can Edit"]}
        onChange={(v) => onChange('defaultSharePermissions', v)}
        isLast
        isDarkMode={isDarkMode}
      />
    </Section>

    <Section title="Live Collaboration & Multiplayer" description="Configure real-time simultaneous editing sessions." isDarkMode={isDarkMode}>
      <ToggleRow 
        title="Allow Live Collaboration" 
        description="Enable multi-cursor live coding sessions with invited developers."
        active={settings.allowLiveCollaboration}
        onChange={(v) => onChange('allowLiveCollaboration', v)}
        isDarkMode={isDarkMode}
      />
      <ToggleRow 
        title="Require Approval to Join" 
        description="Prompt the session host to accept or deny new participants joining the session."
        active={settings.requireApprovalToJoin ?? true}
        onChange={(v) => onChange('requireApprovalToJoin', v)}
        isDarkMode={isDarkMode}
      />
      <ToggleRow 
        title="Enable Share Expiration" 
        description="Automatically deactivate public share links after a specified duration."
        active={settings.enableShareExpiration}
        onChange={(v) => onChange('enableShareExpiration', v)}
        isDarkMode={isDarkMode}
      />
      <SelectRow 
        title="Share Expiration Time" 
        description="Time until an active sharing link expires."
        value={settings.shareExpirationTime || "7 Days"}
        options={["1 Hour", "24 Hours", "7 Days", "30 Days"]}
        onChange={(v) => onChange('shareExpirationTime', v)}
        disabled={!settings.enableShareExpiration}
        isLast
        isDarkMode={isDarkMode}
      />
    </Section>
  </div>
);

export default SharingSettings;
