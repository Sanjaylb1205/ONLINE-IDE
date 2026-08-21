import React from 'react';
import { Section, ToggleRow, SelectRow, InputRow, ActionRow } from './SharedComponents';
import { FiExternalLink } from 'react-icons/fi';

const HelpSettings = ({ isDarkMode }) => (
  <div className="space-y-6">
    <Section title='Help & Support' description="Get help with the IDE." isDarkMode={isDarkMode}>
      <ActionRow 
        title="Documentation" 
        description="Read the official guides and tutorials."
        buttonText="View Docs"
        icon={FiExternalLink}
        onClick={() => window.open('https://example.com/docs', '_blank')}
        isDarkMode={isDarkMode}
      />
      <ActionRow 
        title="Report an Issue" 
        description="Found a bug? Let us know so we can fix it."
        buttonText="Report Bug"
        icon={FiExternalLink}
        onClick={() => window.open('https://example.com/issues', '_blank')}
        isDarkMode={isDarkMode}
      />
      <ActionRow 
        title="Contact Support" 
        description="Reach out to our customer support team."
        buttonText="Email Support"
        icon={FiExternalLink}
        onClick={() => window.location.href = "mailto:support@example.com"}
        isLast
        isDarkMode={isDarkMode}
      />
    </Section>
    <div className="text-center text-sm text-gray-500 mt-8">
        Online IDE Version 1.2.0 (Build 8472)
    </div>
  </div>
);

export default HelpSettings;
