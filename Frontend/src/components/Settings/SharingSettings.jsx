import React from 'react';
import { Section, ToggleRow, SelectRow, InputRow, ActionRow } from './SharedComponents';

const SharingSettings = ({ settings, onChange, isDarkMode }) => (
  <div className="space-y-6">
    <Section title='Collaboration & Sharing' description="Control who can access your code." isDarkMode={isDarkMode}>
      <ToggleRow 
        title="Allow Live Collaboration" 
        description="Let others edit your code in real-time."
        active={settings.allowLiveCollaboration}
        onChange={(v) => onChange('allowLiveCollaboration', v)}
        isDarkMode={isDarkMode}
      />
      <SelectRow 
        title="Default Share Permissions" 
        description="The default role given to people with a share link."
        value={settings.defaultSharePermissions || "View"}
        options={["View", "Edit"]}
        onChange={(v) => onChange('defaultSharePermissions', v)}
        isDarkMode={isDarkMode}
      />
      <ToggleRow 
        title="Require Approval to Join" 
        description="Manually approve people who click your share link."
        active={settings.requireApprovalToJoin}
        onChange={(v) => onChange('requireApprovalToJoin', v)}
        isDarkMode={isDarkMode}
      />
      <ToggleRow 
        title="Enable Share Expiration" 
        description="Automatically revoke share links after a certain time."
        active={settings.enableShareExpiration}
        onChange={(v) => onChange('enableShareExpiration', v)}
        isDarkMode={isDarkMode}
      />
      <SelectRow 
        title="Share Expiration Time" 
        description="When share links expire (if enabled)."
        value={settings.shareExpirationTime || "24h"}
        options={["1h", "24h", "7d", "30d"]}
        onChange={(v) => onChange('shareExpirationTime', v)}
        isLast
        isDarkMode={isDarkMode}
      />
    </Section>
  </div>
);

export default SharingSettings;
