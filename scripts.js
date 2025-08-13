class GoogleTranslator {
  static SUPPORTED_LANGUAGES = ["en", "es", "pt", "zh"];

  static FULL_LANGUAGES_CODES = {
    es: "es-ES",
    en: "en-US",
    pt: "pt-PT",
    zh: "zh-CN",
  };

  static DEFAULT_SOURCE_LANGUAGE = "es";
  static DEFAULT_TARGET_LANGUAGE = "en";

  constructor() {
    this.init();
    this.setupEventListeners();

    this.translationTimeout = null;
    this.currentTranslator = null;
    this.currentTranslatorKey = null;
    this.currentDetector = null;
  }

  init() {
    this.inputText = document.getElementById("inputText");
    this.outputText = document.getElementById("outputText");

    this.sourceLanguage = document.getElementById("sourceLanguage");
    this.targetLanguage = document.getElementById("targetLanguage");

    this.copyButton = document.getElementById("copyButton");
    this.swapLanguagesButton = document.getElementById("swapLanguages");

    this.targetLanguage.value = GoogleTranslator.DEFAULT_TARGET_LANGUAGE;

    this.checkAPISupport();
  }

  checkAPISupport() {
    this.hasNativeTranslator = "Translator" in window;
    this.hasNativeDetector = "LanguageDetector" in window;

    if (!this.hasNativeDetector || !this.hasNativeTranslator) {
      console.warn(
        "APIs nativas de traducción y detección de idioma NO soportadas en tu navegador."
      );
    } else {
      console.log("✅ APIs nativas de IA disponibles");
    }
  }

  setupEventListeners() {
    this.inputText.addEventListener("input", () => {
      this.debounceTranslate();
    });

    this.sourceLanguage.addEventListener("change", () => this.translate());
    this.targetLanguage.addEventListener("change", () => this.translate());

    this.swapLanguagesButton.addEventListener("click", () =>
      this.swapLanguages()
    );
  }

  debounceTranslate () {
    clearTimeout(this.translationTimeout)
    this.translationTimeout = setTimeout(() => {
      this.translate()
    }, 500)
  }

  updateDetectedLanguage (detectedLanguage) {
    // Actualizar visualmente el idioma detectado
    const option = this.sourceLanguage.querySelector(`option[value="${detectedLanguage}"]`)

    if (option) {
      const autoOption = this.sourceLanguage.querySelector(`option[value="auto"]`)
      autoOption.textContent = `Detectar idioma (${option.textContent})`
    }
  }

  async getTranslation (text) {
    const sourceLanguage = this.sourceLanguage.value === 'auto'
    ? await this.detectLanguage(text)
    : this.sourceLanguage.value

    const targetLanguage = this.targetLanguage.value
    if (sourceLanguage === targetLanguage) return text 

    try {
      const status = await window.Translator.availability({
        sourceLanguage,
        targetLanguage
      })

      if(status === 'unavailable') {
        throw new Error('No disponible')
      }
      
    } catch(error) {
      console.error(error)
    }

    const translatorKey = `${sourceLanguage}-${targetLanguage}`
    try {
      if(
        !this.currentTranslator ||
        this.currentTranslatorKey !== translatorKey
      ) {
        this.currentTranslator = await window.Translator.create({
          sourceLanguage,
          targetLanguage,
          monitor: (monitor) => {
            monitor.addEventListener("downloadprogress", (e) => {
              this.outputText.innerHTML = `<span>Descargando modelo: ${Math.floor(e.loaded * 100)}%</span>`
            })
          }
        })
      }

      this.currentTranslatorKey = translatorKey

      const translation = await this.currentTranslator.translate(text)
      return translation 

    } catch (error) {
      console.error(error) 
    }
  }

  async translate() {
    const text = this.inputText.value.trim()
    if(!text) {
      this.outputText.textContent = ''
      return 
    }

    this.outputText.textContent = 'Traduciendo...'  

    if(this.sourceLanguage.value === 'auto') {
      const detectedLanguage = await this.detectLanguage(text)
      this.updateDetectedLanguage(detectedLanguage)
    }

    try {
      const translation = await this.getTranslation(text)
      this.outputText.textContent = translation 
    } catch(error) {
      console.error(error)
      const hasSupport = this.checkAPISupport()
      if(!hasSupport) {
        this.outputText.textContent = '¡Error! No tienes soporte nativo a la API de traducción con IA'
        return
      }

      this.outputText.textContent = 'Error'
    }
  }

  async swapLanguages() {
    if(this.sourceLanguage.value === 'auto') {
      const detectedLanguage = await this.detectLanguage(this.inputText.value)
      this.sourceLanguage.value = detectedLanguage  
    }

    const temporalLanguage = this.sourceLanguage.value 
    this.sourceLanguage.value = this.targetLanguage.value 
    this.targetLanguage.value = temporalLanguage

    this.inputText.value = this.outputText.value 
    this.outputText.value = ""

    if(this.inputText.value.trim()) {
      this.translate()
    }

  }

  getFullLanguageCode(languageCode) {
    return GoogleTranslator.FULL_LANGUAGES_CODES[languageCode] ?? GoogleTranslator.DEFAULT_SOURCE_LANGUAGE
  }

  async detectLanguage (text) {
    try {
      if (!this.currentDetector) {
        this.currentDetector = await window.LanguageDetector.create({
          expectedInputLanguages: GoogleTranslator.SUPPORTED_LANGUAGES
        })
      }

      const results = await this.currentDetector.detect(text) 
      const detectedLanguage = results[0]?.detectedLanguage

      return detectedLanguage === 'und' ? GoogleTranslator.DEFAULT_SOURCE_LANGUAGE : detectedLanguage

    } catch(error) {
      console.error("no se pudo averiguar: ", error) 
      return GoogleTranslator.DEFAULT_SOURCE_LANGUAGE
    }
  }
}

const googleTranslator = new GoogleTranslator();