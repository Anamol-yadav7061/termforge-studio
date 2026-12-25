import { UiLanguage } from '../types/config';

export interface UiStrings {
  nav: {
    about: string;
    stack: string;
    studio: string;
    readme: string;
    links: string;
    downloadZip: string;
    downloadSh: string;
    exporting: string;
  };
  modes: {
    normal: string;
    hacker: string;
    dev: string;
  };
  hero: {
    eyebrow: string;
    title: string;
    lead: string;
    primaryCta: string;
    secondaryCta: string;
    stats: { value: string; label: string }[];
  };
  about: {
    heading: string;
    subheading: string;
  };
  stack: {
    heading: string;
    subheading: string;
    skillsHeading: string;
    skillsSubheading: string;
    searchPlaceholder: string;
    emptyText: string;
    resetFilter: string;
    showingLabel: string;
  };
  studio: {
    heading: string;
    subheading: string;
    tabBuilder: string;
    tabThemes: string;
    tabRepo: string;
    tabProfileReadme: string;
    tryTyping: string;
    replayFx: string;
    clear: string;
    quickDownloads: string;
  };
  links: {
    heading: string;
    subheading: string;
    copyEmail: string;
    copiedEmail: string;
    supportNote: string;
    statsHeading: string;
    statsFallback: string;
  };
  footer: {
    note: string;
    reset: string;
    exportRepo: string;
  };
}

export const COPY: Record<UiLanguage, UiStrings> = {
  hi: {
    nav: {
      about: 'परिचय',
      stack: 'टेक्नोलॉजी',
      studio: 'स्टूडियो',
      readme: 'README',
      links: 'लिंक्स',
      downloadZip: 'ZIP (.sh + .py)',
      downloadSh: 'डाउनलोड .sh',
      exporting: 'तैयार हो रहा...',
    },
    modes: {
      normal: 'नॉर्मल मोड',
      hacker: 'हैकर मोड',
      dev: 'डेवलपर मोड',
    },
    hero: {
      eyebrow: 'फुल-स्टैक डेवलपर · बग बाउंटी हंटर · एथिकल हैकर',
      title: 'अनमोल कुमार यादव',
      lead: 'मैं दिन में वेबसाइट और मोबाइल ऐप बनाता हूँ, और कानूनी रूप से उनकी सुरक्षा जांच करके बग्स ढूँढता हूँ ताकि वे और सुरक्षित बनें। मेरे बारे में जानें, सभी प्लेटफॉर्म पर फ़ॉलो करें, या नीचे अपना खुद का 3D टर्मिनल सेटअप बनाएँ।',
      primaryCta: 'टर्मिनल स्टूडियो खोलें',
      secondaryCta: 'फ़ॉलो और संपर्क करें',
      stats: [
        { value: '5 OS', label: 'macOS, Windows, Linux, Kali व Termux' },
        { value: '18 थीम', label: 'AMOLED, हैकर व डेवलपर स्टाइल' },
        { value: 'PNG → #', label: 'फ़ोटो को # ASCII आर्ट में बदलें' },
        { value: '.sh .py .cpp', label: 'अपनी पसंद के फ़ॉर्मेट में डाउनलोड' },
      ],
    },
    about: {
      heading: 'मेरा परिचय और काम',
      subheading: 'सुरक्षित वेब और ऐप बनाना, तथा असली वेबसाइटों पर जिम्मेदारी से बग बाउंटी रिसर्च करना।',
    },
    stack: {
      heading: 'टेक्नोलॉजी और टूल्स',
      subheading: 'वे भाषाएँ, फ़्रेमवर्क, क्लाउड प्लेटफॉर्म और सुरक्षा टूल्स जिन पर मैं काम करता हूँ।',
      skillsHeading: 'मेरी सीखने की प्रगति और स्किल्स',
      skillsSubheading: 'Python, JavaScript, Java, C++, Bash और वेब सिक्योरिटी में मेरी वर्तमान पकड़।',
      searchPlaceholder: 'भाषा या टूल खोजें...',
      emptyText: 'आपकी खोज से कोई टेक्नोलॉजी मेल नहीं खाई।',
      resetFilter: 'फ़िल्टर रीसेट करें',
      showingLabel: 'टेक्नोलॉजी दिखाई जा रही हैं',
    },
    studio: {
      heading: 'अपना टर्मिनल व पिक्चर स्टूडियो कस्टमाइज़ करें',
      subheading: 'यहाँ आप मेरी वेबसाइट नहीं, बल्कि सिर्फ़ अपना टर्मिनल सेटअप बदलते हैं — नीचे फ़ोटो अपलोड करें या स्क्रीन पर चित्र बनाएँ, रंगीन/# ASCII आर्ट चुनें और सीधे .sh या .py डाउनलोड करें।',
      tabBuilder: 'कस्टमाइज़र',
      tabThemes: '18 थीम्स',
      tabRepo: 'रिपॉज़िटरी एक्सपोर्ट',
      tabProfileReadme: 'प्रोफ़ाइल README',
      tryTyping: 'लिखकर देखें:',
      replayFx: 'दोबारा चलाएँ',
      clear: 'साफ़ करें',
      quickDownloads: 'सीधा डाउनलोड (अपनी पसंद का फ़ॉर्मेट चुनें):',
    },
    links: {
      heading: 'फ़ॉलो और संपर्क करें',
      subheading: 'वेब/ऐप प्रोजेक्ट, बग बाउंटी सहयोग या सुरक्षा रिसर्च के लिए किसी भी लिंक पर जुड़ें।',
      copyEmail: 'ईमेल कॉपी करें',
      copiedEmail: 'कॉपी हो गया!',
      supportNote: 'यदि मेरी ओपन-सोर्स स्क्रिप्ट या सिक्योरिटी सामग्री आपको उपयोगी लगे, तो Buy Me a Coffee पर सहयोग करें।',
      statsHeading: 'GitHub गतिविधि',
      statsFallback: 'इस नेटवर्क पर लाइव कार्ड लोड नहीं हो सका। सीधे github.com/Anamol-yadav7061 देखें।',
    },
    footer: {
      note: 'अनमोल कुमार यादव · TermForge टर्मिनल स्टूडियो',
      reset: 'स्टूडियो रीसेट करें',
      exportRepo: 'रिपॉज़िटरी एक्सपोर्ट',
    },
  },
  en: {
    nav: {
      about: 'About',
      stack: 'Stack',
      studio: 'Studio',
      readme: 'README',
      links: 'Links',
      downloadZip: 'ZIP (.sh + .py)',
      downloadSh: 'Download .sh',
      exporting: 'Exporting...',
    },
    modes: {
      normal: 'Normal Mode',
      hacker: 'Hacker Mode',
      dev: 'Developer Mode',
    },
    hero: {
      eyebrow: 'Full-Stack Developer · Bug Bounty Hunter · Ethical Hacker',
      title: 'Anmol Kumar Yadav',
      lead: 'I build websites and apps by day, and break them legally to uncover bugs and make them safer. Explore my stack, follow me everywhere, or generate your own cross-platform 3D terminal setup below.',
      primaryCta: 'Launch Terminal Studio',
      secondaryCta: 'Follow & Connect',
      stats: [
        { value: '5 OS', label: 'macOS, Windows, Linux, Kali & Termux' },
        { value: '18 Themes', label: 'AMOLED, cyber & developer styles' },
        { value: 'PNG → #', label: 'Convert any photo to # ASCII art' },
        { value: '.sh .py .cpp', label: 'Download in your chosen format' },
      ],
    },
    about: {
      heading: 'About & Focus',
      subheading: 'Building resilient products and hunting real-world web vulnerabilities responsibly.',
    },
    stack: {
      heading: 'Tech Stack',
      subheading: 'Curated tools, languages, cloud platforms, and security frameworks I work with.',
      skillsHeading: 'Core Skills & Proficiency',
      skillsSubheading: 'My current skill level across Python, JavaScript, Java, C++, Bash, and web security.',
      searchPlaceholder: 'Search languages, frameworks, tools...',
      emptyText: 'No technologies match your current search.',
      resetFilter: 'Reset filters',
      showingLabel: 'technologies shown',
    },
    studio: {
      heading: 'Customize Your Terminal & Picture Studio',
      subheading: 'Changes here apply only to your own terminal export — upload a photo or draw on the canvas below, switch between # and colored ANSI ASCII, and download .sh or .py directly.',
      tabBuilder: 'Builder',
      tabThemes: '18 Themes',
      tabRepo: 'Repo Export',
      tabProfileReadme: 'Profile README',
      tryTyping: 'Try typing:',
      replayFx: 'Replay FX',
      clear: 'Clear',
      quickDownloads: 'Direct download (pick your format):',
    },
    links: {
      heading: 'Follow & Connect',
      subheading: 'Reach out for web/app projects, bug bounty collaboration, security research, or say hello.',
      copyEmail: 'Copy Email',
      copiedEmail: 'Copied!',
      supportNote: 'If my open-source scripts or security content help you, consider buying me a coffee.',
      statsHeading: 'GitHub Activity',
      statsFallback: 'Live stats card unavailable in this network. Visit github.com/Anamol-yadav7061 directly.',
    },
    footer: {
      note: 'Anmol Kumar Yadav · Powered by TermForge Studio',
      reset: 'Reset studio defaults',
      exportRepo: 'Export terminal repo',
    },
  },
};
