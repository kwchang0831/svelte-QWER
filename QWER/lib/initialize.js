import { UserConfig } from '../../user/config/QWER.config.js';

export const initialize = async () => {
  // Get unique language values
  const languages = [...new Set(Object.values(UserConfig.languageConfig).filter(lang => lang))];
  
  // Define dependencies for languages that require other languages to be loaded first
  const dependencies = {
    'cpp': ['clike', 'c'],
    'csharp': ['clike'],
    'java': ['clike'],
    'php': ['markup-templating', 'clike'],
    'objectivec': ['c'],
  };
  
  // Load languages with their dependencies
  for (const lang of languages) {
    // Load dependencies first if they exist
    if (dependencies[lang]) {
      for (const dep of dependencies[lang]) {
        if (languages.includes(dep)) {
          try {
            await import(`prismjs/components/prism-${dep}.min.js`);
          } catch (e) {
            console.warn(`Failed to load dependency ${dep} for ${lang}`);
          }
        }
      }
    }
    
    // Load the language itself
    if (lang === 'svelte') {
      await import(`prism-svelte`);
    } else {
      try {
        await import(`prismjs/components/prism-${lang}.min.js`);
      } catch (e) {
        console.warn(`Failed to load language ${lang}`);
      }
    }
  }
};
