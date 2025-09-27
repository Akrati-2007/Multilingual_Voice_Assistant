"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Mic, MicOff, Volume2, VolumeX, Settings, MessageCircle, Upload, Plus } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

declare global {
  interface Window {
    SpeechRecognition: any
    webkitSpeechRecognition: any
  }
}

// Language configurations with speech recognition codes
const LANGUAGES = {
  "en-US": { name: "English", flag: "🇺🇸", voice: "en-US" },
  "hi-IN": { name: "हिंदी (Hindi)", flag: "🇮🇳", voice: "hi-IN" },
  "mr-IN": { name: "मराठी (Marathi)", flag: "🇮🇳", voice: "mr-IN" },
  "kn-IN": { name: "ಕನ್ನಡ (Kannada)", flag: "🇮🇳", voice: "kn-IN" },
  "ta-IN": { name: "தமிழ் (Tamil)", flag: "🇮🇳", voice: "ta-IN" },
  "te-IN": { name: "తెలుగు (Telugu)", flag: "🇮🇳", voice: "te-IN" },
  "gu-IN": { name: "ગુજરાતી (Gujarati)", flag: "🇮🇳", voice: "gu-IN" },
  "bn-IN": { name: "বাংলা (Bengali)", flag: "🇮🇳", voice: "bn-IN" },
  "pa-IN": { name: "ਪੰਜਾਬੀ (Punjabi)", flag: "🇮🇳", voice: "pa-IN" },
  "ur-IN": { name: "اردو (Urdu)", flag: "🇮🇳", voice: "ur-IN" },
}

const FIELD_PATTERNS = {
  herbName: {
    "en-US": ["herb name", "plant name", "crop name", "herb", "plant", "crop"],
    "hi-IN": ["जड़ी बूटी का नाम", "पौधे का नाम", "फसल का नाम", "जड़ी बूटी", "पौधा", "फसल", "herb ka naam", "plant ka naam"],
    "mr-IN": ["औषधी वनस्पतीचे नाव", "रोपाचे नाव", "पिकाचे नाव", "औषधी", "रोप", "पीक"],
    "kn-IN": ["ಔಷಧೀಯ ಸಸ್ಯದ ಹೆಸರು", "ಸಸ್ಯದ ಹೆಸರು", "ಬೆಳೆಯ ಹೆಸರು", "ಔಷಧೀಯ ಸಸ್ಯ", "ಸಸ್ಯ", "ಬೆಳೆ"],
    "ta-IN": ["மூலிகையின் பெயர்", "தாவரத்தின் பெயர்", "பயிரின் பெயர்", "மூலிகை", "தாவரம்", "பயிர்"],
    "te-IN": ["మూలిక పేరు", "మొక్క పేరు", "పంట పేరు", "మూలిక", "మొక్క", "పంట"],
  },
  quantity: {
    "en-US": ["quantity", "amount", "how much", "how many", "count"],
    "hi-IN": ["मात्रा", "संख्या", "कितना", "कितनी", "quantity", "amount"],
    "mr-IN": ["प्रमाण", "संख्या", "किती", "quantity"],
    "kn-IN": ["ಪ್ರಮಾಣ", "ಸಂಖ್ಯೆ", "ಎಷ್ಟು", "quantity"],
    "ta-IN": ["அளவு", "எண்ணிக்கை", "எவ்வளவு", "quantity"],
    "te-IN": ["పరిమాణం", "సంఖ్య", "ఎంత", "quantity"],
  },
  location: {
    "en-US": ["location", "place", "where", "field", "farm"],
    "hi-IN": ["स्थान", "जगह", "कहाँ", "खेत", "location", "place"],
    "mr-IN": ["स्थान", "जागा", "कुठे", "शेत", "location"],
    "kn-IN": ["ಸ್ಥಳ", "ಎಲ್ಲಿ", "ಹೊಲ", "location"],
    "ta-IN": ["இடம்", "எங்கே", "வயல்", "location"],
    "te-IN": ["స్థలం", "ఎక్కడ", "పొలం", "location"],
  },
  date: {
    "en-US": ["date", "when", "day", "time"],
    "hi-IN": ["तारीख", "दिनांक", "कब", "समय", "date"],
    "mr-IN": ["तारीख", "दिनांक", "केव्हा", "date"],
    "kn-IN": ["ದಿನಾಂಕ", "ಯಾವಾಗ", "date"],
    "ta-IN": ["தேதி", "எப்போது", "date"],
    "te-IN": ["తేదీ", "ఎప్పుడు", "date"],
  },
}

const getVoiceCommandExamples = (language: keyof typeof LANGUAGES) => {
  const examples = {
    "en-US": {
      herbName: ["Herb name Tulsi", "Plant name Neem", "Crop name Aloe Vera"],
      quantity: ["Quantity 5 kilograms", "Amount 100 plants", "How much 2 kg"],
      location: ["Location North field", "Place Greenhouse 1", "Where Farm section A"],
      date: ["Date today", "Date 2025-01-20", "When yesterday"],
    },
    "hi-IN": {
      herbName: ["herb ka naam tulsi hai", "जड़ी बूटी का नाम तुलसी", "पौधे का नाम नीम"],
      quantity: ["मात्रा 5 किलो", "quantity 100 plants", "कितना 2 किलो"],
      location: ["स्थान उत्तरी खेत", "location greenhouse", "जगह फार्म सेक्शन ए"],
      date: ["तारीख आज", "date today", "कब कल"],
    },
    "mr-IN": {
      herbName: ["औषधी वनस्पतीचे नाव तुलसी", "herb name tulsi", "रोपाचे नाव नीम"],
      quantity: ["प्रमाण 5 किलो", "quantity 100 plants", "किती 2 किलो"],
      location: ["स्थान उत्तर शेत", "location greenhouse", "जागा फार्म सेक्शन"],
      date: ["तारीख आज", "date today", "केव्हा कल"],
    },
    "kn-IN": {
      herbName: ["ಔಷಧೀಯ ಸಸ್ಯದ ಹೆಸರು ತುಳಸಿ", "herb name tulsi", "ಸಸ್ಯದ ಹೆಸರು ನೀಮ್"],
      quantity: ["ಪ್ರಮಾಣ 5 ಕಿಲೋ", "quantity 100 plants", "ಎಷ್ಟು 2 ಕಿಲೋ"],
      location: ["ಸ್ಥಳ ಉತ್ತರ ಹೊಲ", "location greenhouse", "ಎಲ್ಲಿ ಫಾರ್ಮ್ ವಿಭಾಗ"],
      date: ["ದಿನಾಂಕ ಇಂದು", "date today", "ಯಾವಾಗ ನಿನ್ನೆ"],
    },
    "ta-IN": {
      herbName: ["மூலிகையின் பெயர் துளசி", "herb name tulsi", "தாவரத்தின் பெயர் வேப்பம்"],
      quantity: ["அளவு 5 கிலோ", "quantity 100 plants", "எவ்வளவு 2 கிலோ"],
      location: ["இடம் வடக்கு வயல்", "location greenhouse", "எங்கே பண்ணை பிரிவு"],
      date: ["தேதி இன்று", "date today", "எப்போது நேற்று"],
    },
    "te-IN": {
      herbName: ["మూలిక పేరు తులసి", "herb name tulsi", "మొక్క పేరు వేప"],
      quantity: ["పరిమాణం 5 కిలో", "quantity 100 plants", "ఎంత 2 కిలో"],
      location: ["స్థలం ఉత్తర పొలం", "location greenhouse", "ఎక్కడ ఫార్మ్ విభాగం"],
      date: ["తేదీ ఈరోజు", "date today", "ఎప్పుడు నిన్న"],
    },
  }

  return examples[language] || examples["en-US"]
}

interface BatchForm {
  herbName: string
  quantity: string
  location: string
  date: string
  photo: File | null
}

export default function FarmingVoiceAssistant() {
  const [isListening, setIsListening] = useState(false)
  const [transcript, setTranscript] = useState("")
  const [response, setResponse] = useState("")
  const [selectedLanguage, setSelectedLanguage] = useState<keyof typeof LANGUAGES>("en-US")
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [conversation, setConversation] = useState<
    Array<{ type: "user" | "assistant"; text: string; timestamp: Date }>
  >([])

  const [batchForm, setBatchForm] = useState<BatchForm>({
    herbName: "",
    quantity: "",
    location: "",
    date: "",
    photo: null,
  })

  const recognitionRef = useRef<any>(null)
  const synthRef = useRef<SpeechSynthesis | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { toast } = useToast()

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition

    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition()

      if (recognitionRef.current) {
        recognitionRef.current.continuous = false
        recognitionRef.current.interimResults = false
        recognitionRef.current.lang = selectedLanguage

        recognitionRef.current.onstart = () => {
          console.log("[v0] Speech recognition started")
          setIsListening(true)
          setTranscript("")
        }

        recognitionRef.current.onresult = (event: any) => {
          const result = event.results[0][0].transcript
          console.log("[v0] Speech recognition result:", result)
          setTranscript(result)
          addToConversation("user", result)
          processVoiceCommand(result)
        }

        recognitionRef.current.onerror = (event: any) => {
          console.error("[v0] Speech recognition error:", event.error)
          setIsListening(false)
          toast({
            title: "Error",
            description: "Speech recognition error occurred",
            variant: "destructive",
          })
        }

        recognitionRef.current.onend = () => {
          console.log("[v0] Speech recognition ended")
          setIsListening(false)
        }
      }
    } else {
      console.log("[v0] Speech recognition not supported")
    }

    // Initialize speech synthesis
    synthRef.current = window.speechSynthesis

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort()
      }
      if (synthRef.current) {
        synthRef.current.cancel()
      }
    }
  }, [selectedLanguage])

  const addToConversation = (type: "user" | "assistant", text: string) => {
    setConversation((prev) => [...prev, { type, text, timestamp: new Date() }])
  }

  const startListening = () => {
    if (!recognitionRef.current) {
      toast({
        title: "Not Supported",
        description: "Speech recognition not supported in your browser. Please use Chrome, Edge, or Safari.",
        variant: "destructive",
      })
      return
    }

    try {
      recognitionRef.current.lang = selectedLanguage
      recognitionRef.current.start()
      console.log("[v0] Starting speech recognition with language:", selectedLanguage)
    } catch (error) {
      console.error("[v0] Error starting recognition:", error)
      toast({
        title: "Error",
        description: "Failed to start speech recognition",
        variant: "destructive",
      })
    }
  }

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop()
    }
    setIsListening(false)
  }

  const speak = (text: string) => {
    if (!synthRef.current) return

    synthRef.current.cancel()

    // For non-English languages, try to speak in English if the original language fails
    const utterance = new SpeechSynthesisUtterance(text)

    // Try to find a voice for the selected language
    const voices = synthRef.current.getVoices()
    const preferredVoice = voices.find(
      (voice) => voice.lang.startsWith(selectedLanguage.split("-")[0]) || voice.lang === selectedLanguage,
    )

    if (preferredVoice) {
      utterance.voice = preferredVoice
      utterance.lang = selectedLanguage
    } else {
      // Fallback to English for better compatibility
      utterance.lang = "en-US"
      const englishVoice = voices.find((voice) => voice.lang.startsWith("en"))
      if (englishVoice) {
        utterance.voice = englishVoice
      }
    }

    utterance.rate = 0.8
    utterance.pitch = 1

    utterance.onstart = () => {
      console.log("[v0] Speech synthesis started")
      setIsSpeaking(true)
    }
    utterance.onend = () => {
      console.log("[v0] Speech synthesis ended")
      setIsSpeaking(false)
    }
    utterance.onerror = (event) => {
      console.log("[v0] Speech synthesis error:", event.error)
      setIsSpeaking(false)
      // Don't show error toast for synthesis issues, just log them
    }

    try {
      synthRef.current.speak(utterance)
    } catch (error) {
      console.log("[v0] Speech synthesis failed:", error)
      setIsSpeaking(false)
    }
  }

  const stopSpeaking = () => {
    if (synthRef.current) {
      synthRef.current.cancel()
      setIsSpeaking(false)
    }
  }

  const processVoiceCommand = (command: string) => {
    const lowerCommand = command.toLowerCase().trim()
    console.log("[v0] Processing voice command:", lowerCommand)
    let responseText = ""
    let fieldUpdated = false

    // Extract field and value from voice command
    const patterns = FIELD_PATTERNS
    const currentLangPatterns = patterns

    // Enhanced herb name detection
    for (const pattern of currentLangPatterns.herbName[selectedLanguage] || []) {
      const patternLower = pattern.toLowerCase()
      if (lowerCommand.includes(patternLower)) {
        // Try multiple regex patterns to extract herb name
        const regexPatterns = [
          new RegExp(`${patternLower}\\s+(.+)`, "i"),
          new RegExp(`(.+)\\s+${patternLower}`, "i"),
          new RegExp(`${patternLower}\\s*:?\\s*(.+)`, "i"),
        ]

        for (const regex of regexPatterns) {
          const match = lowerCommand.match(regex)
          if (match && match[1]) {
            const herbName = match[1]
              .trim()
              .replace(/hai$|है$/, "")
              .trim()
            if (herbName && herbName.length > 0) {
              setBatchForm((prev) => ({ ...prev, herbName }))
              responseText = `Herb name updated: ${herbName}`
              fieldUpdated = true
              console.log("[v0] Updated herb name:", herbName)
              break
            }
          }
        }
        if (fieldUpdated) break
      }
    }

    // Enhanced quantity detection
    if (!fieldUpdated) {
      for (const pattern of currentLangPatterns.quantity[selectedLanguage] || []) {
        const patternLower = pattern.toLowerCase()
        if (lowerCommand.includes(patternLower)) {
          const regexPatterns = [
            new RegExp(`${patternLower}\\s+(.+)`, "i"),
            new RegExp(`(.+)\\s+${patternLower}`, "i"),
            new RegExp(`${patternLower}\\s*:?\\s*(.+)`, "i"),
          ]

          for (const regex of regexPatterns) {
            const match = lowerCommand.match(regex)
            if (match && match[1]) {
              const quantity = match[1]
                .trim()
                .replace(/hai$|है$/, "")
                .trim()
              if (quantity && quantity.length > 0) {
                setBatchForm((prev) => ({ ...prev, quantity }))
                responseText = `Quantity updated: ${quantity}`
                fieldUpdated = true
                console.log("[v0] Updated quantity:", quantity)
                break
              }
            }
          }
          if (fieldUpdated) break
        }
      }
    }

    // Enhanced location detection
    if (!fieldUpdated) {
      for (const pattern of currentLangPatterns.location[selectedLanguage] || []) {
        const patternLower = pattern.toLowerCase()
        if (lowerCommand.includes(patternLower)) {
          const regexPatterns = [
            new RegExp(`${patternLower}\\s+(.+)`, "i"),
            new RegExp(`(.+)\\s+${patternLower}`, "i"),
            new RegExp(`${patternLower}\\s*:?\\s*(.+)`, "i"),
          ]

          for (const regex of regexPatterns) {
            const match = lowerCommand.match(regex)
            if (match && match[1]) {
              const location = match[1]
                .trim()
                .replace(/hai$|है$/, "")
                .trim()
              if (location && location.length > 0) {
                setBatchForm((prev) => ({ ...prev, location }))
                responseText = `Location updated: ${location}`
                fieldUpdated = true
                console.log("[v0] Updated location:", location)
                break
              }
            }
          }
          if (fieldUpdated) break
        }
      }
    }

    // Enhanced date detection
    if (!fieldUpdated) {
      for (const pattern of currentLangPatterns.date[selectedLanguage] || []) {
        const patternLower = pattern.toLowerCase()
        if (lowerCommand.includes(patternLower)) {
          const regexPatterns = [
            new RegExp(`${patternLower}\\s+(.+)`, "i"),
            new RegExp(`(.+)\\s+${patternLower}`, "i"),
            new RegExp(`${patternLower}\\s*:?\\s*(.+)`, "i"),
          ]

          for (const regex of regexPatterns) {
            const match = lowerCommand.match(regex)
            if (match && match[1]) {
              let date = match[1]
                .trim()
                .replace(/hai$|है$/, "")
                .trim()

              // Handle common date words
              if (date === "today" || date === "आज" || date === "aaj") {
                date = new Date().toISOString().split("T")[0]
              } else if (date === "tomorrow" || date === "कल" || date === "kal") {
                const tomorrow = new Date()
                tomorrow.setDate(tomorrow.getDate() + 1)
                date = tomorrow.toISOString().split("T")[0]
              }

              if (date && date.length > 0) {
                setBatchForm((prev) => ({ ...prev, date }))
                responseText = `Date updated: ${date}`
                fieldUpdated = true
                console.log("[v0] Updated date:", date)
                break
              }
            }
          }
          if (fieldUpdated) break
        }
      }
    }

    // If no field pattern matched, try to detect direct values (common herbs)
    if (!fieldUpdated) {
      const commonHerbs = [
        "tulsi",
        "तुलसी",
        "neem",
        "नीम",
        "aloe vera",
        "एलोवेरा",
        "mint",
        "पुदीना",
        "basil",
        "turmeric",
        "हल्दी",
        "ginger",
        "अदरक",
      ]
      for (const herb of commonHerbs) {
        if (lowerCommand.includes(herb.toLowerCase())) {
          setBatchForm((prev) => ({ ...prev, herbName: herb }))
          responseText = `Herb name set to: ${herb}`
          fieldUpdated = true
          console.log("[v0] Detected herb name:", herb)
          break
        }
      }
    }

    // If still no field updated, provide helpful guidance
    if (!fieldUpdated) {
      const examples = getVoiceCommandExamples(selectedLanguage)
      responseText = `I heard: "${command}". Try saying: "${examples.herbName[0]}" or "${examples.quantity[0]}"`
    }

    setResponse(responseText)
    addToConversation("assistant", responseText)
    speak(responseText)
  }

  const handleInputChange = (field: keyof BatchForm, value: string) => {
    setBatchForm((prev) => ({ ...prev, [field]: value }))
  }

  const handlePhotoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      setBatchForm((prev) => ({ ...prev, photo: file }))
      toast({
        title: "Photo uploaded",
        description: `Selected: ${file.name}`,
      })
    }
  }

  const handleSubmit = () => {
    if (!batchForm.herbName || !batchForm.quantity || !batchForm.location || !batchForm.date) {
      toast({
        title: "Incomplete Form",
        description: "Please fill all required fields",
        variant: "destructive",
      })
      return
    }

    toast({
      title: "Batch Added Successfully!",
      description: `${batchForm.herbName} batch has been recorded`,
    })

    // Reset form
    setBatchForm({
      herbName: "",
      quantity: "",
      location: "",
      date: "",
      photo: null,
    })
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 dark:from-gray-900 dark:to-gray-800 p-4">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <Card>
          <CardHeader className="text-center">
            <CardTitle className="text-3xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
              🌿 Multilingual Farming Voice Assistant
            </CardTitle>
            <p className="text-muted-foreground">Add new batches using voice commands in your preferred language</p>
          </CardHeader>
        </Card>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Voice Controls */}
          <div className="space-y-6">
            {/* Language Selection */}
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <Settings className="h-5 w-5" />
                  <Select
                    value={selectedLanguage}
                    onValueChange={(value: keyof typeof LANGUAGES) => setSelectedLanguage(value)}
                  >
                    <SelectTrigger className="w-64">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(LANGUAGES).map(([code, lang]) => (
                        <SelectItem key={code} value={code}>
                          <span className="flex items-center gap-2">
                            <span>{lang.flag}</span>
                            <span>{lang.name}</span>
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            {/* Voice Controls */}
            <Card>
              <CardContent className="pt-6">
                <div className="flex justify-center gap-4">
                  <Button
                    onClick={isListening ? stopListening : startListening}
                    size="lg"
                    variant={isListening ? "destructive" : "default"}
                    className="flex items-center gap-2"
                  >
                    {isListening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                    {isListening ? "Stop Listening" : "Start Voice Input"}
                  </Button>

                  <Button
                    onClick={isSpeaking ? stopSpeaking : () => speak("Voice assistant ready for farming inputs")}
                    size="lg"
                    variant={isSpeaking ? "destructive" : "secondary"}
                    className="flex items-center gap-2"
                  >
                    {isSpeaking ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
                    {isSpeaking ? "Stop Speaking" : "Test Voice"}
                  </Button>
                </div>

                {isListening && (
                  <div className="mt-4 text-center">
                    <div className="inline-flex items-center gap-2 px-4 py-2 bg-green-100 dark:bg-green-900 rounded-full">
                      <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                      <span className="text-sm font-medium">Listening for farming inputs...</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Current Interaction */}
            {(transcript || response) && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MessageCircle className="h-5 w-5" />
                    Voice Interaction
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {transcript && (
                    <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                      <p className="text-sm text-muted-foreground mb-1">You said:</p>
                      <p className="font-medium">{transcript}</p>
                    </div>
                  )}
                  {response && (
                    <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                      <p className="text-sm text-muted-foreground mb-1">Assistant:</p>
                      <p className="font-medium">{response}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle>Voice Commands Examples ({LANGUAGES[selectedLanguage].name})</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4 text-sm">
                  {(() => {
                    const examples = getVoiceCommandExamples(selectedLanguage)
                    return (
                      <>
                        <div>
                          <h4 className="font-semibold mb-2 text-green-600">🌿 Herb Name:</h4>
                          <ul className="space-y-1 text-muted-foreground">
                            {examples.herbName.map((example, index) => (
                              <li key={index}>• "{example}"</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <h4 className="font-semibold mb-2 text-blue-600">⚖️ Quantity:</h4>
                          <ul className="space-y-1 text-muted-foreground">
                            {examples.quantity.map((example, index) => (
                              <li key={index}>• "{example}"</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <h4 className="font-semibold mb-2 text-purple-600">📍 Location:</h4>
                          <ul className="space-y-1 text-muted-foreground">
                            {examples.location.map((example, index) => (
                              <li key={index}>• "{example}"</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <h4 className="font-semibold mb-2 text-orange-600">📅 Date:</h4>
                          <ul className="space-y-1 text-muted-foreground">
                            {examples.date.map((example, index) => (
                              <li key={index}>• "{example}"</li>
                            ))}
                          </ul>
                        </div>
                      </>
                    )
                  })()}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Batch Form */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Plus className="h-5 w-5" />
                  Add New Batch
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="herbName">Herb Name *</Label>
                  <Input
                    id="herbName"
                    value={batchForm.herbName}
                    onChange={(e) => handleInputChange("herbName", e.target.value)}
                    placeholder="e.g., Tulsi, Neem, Aloe Vera"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="quantity">Quantity *</Label>
                  <Input
                    id="quantity"
                    value={batchForm.quantity}
                    onChange={(e) => handleInputChange("quantity", e.target.value)}
                    placeholder="e.g., 5 kg, 100 plants"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="location">Location *</Label>
                  <Input
                    id="location"
                    value={batchForm.location}
                    onChange={(e) => handleInputChange("location", e.target.value)}
                    placeholder="e.g., North Field, Greenhouse 1"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="date">Date *</Label>
                  <Input
                    id="date"
                    type="date"
                    value={batchForm.date}
                    onChange={(e) => handleInputChange("date", e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="photo">Upload Photo (Optional)</Label>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex items-center gap-2"
                    >
                      <Upload className="h-4 w-4" />
                      Choose Photo
                    </Button>
                    {batchForm.photo && <Badge variant="secondary">{batchForm.photo.name}</Badge>}
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </div>

                <Button onClick={handleSubmit} className="w-full" size="lg">
                  Add Batch
                </Button>
              </CardContent>
            </Card>

            {/* Form Preview */}
            {(batchForm.herbName || batchForm.quantity || batchForm.location || batchForm.date) && (
              <Card>
                <CardHeader>
                  <CardTitle>Current Batch Preview</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 text-sm">
                    {batchForm.herbName && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Herb:</span>
                        <span className="font-medium">{batchForm.herbName}</span>
                      </div>
                    )}
                    {batchForm.quantity && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Quantity:</span>
                        <span className="font-medium">{batchForm.quantity}</span>
                      </div>
                    )}
                    {batchForm.location && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Location:</span>
                        <span className="font-medium">{batchForm.location}</span>
                      </div>
                    )}
                    {batchForm.date && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Date:</span>
                        <span className="font-medium">{batchForm.date}</span>
                      </div>
                    )}
                    {batchForm.photo && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Photo:</span>
                        <span className="font-medium">{batchForm.photo.name}</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
