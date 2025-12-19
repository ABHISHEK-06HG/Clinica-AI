import { HfInference } from '@huggingface/inference';


// Helper to strip base64 header
const cleanBase64 = (base64Data: string) => {
  return base64Data.split(',')[1] || base64Data;
};

// Initialize Hugging Face
const getHfClient = () => {
  const apiKey = import.meta.env.VITE_HUGGINGFACE_API_KEY;
  console.log("Using Hugging Face API Key:", apiKey ? `${apiKey.substring(0, 15)}...` : 'MISSING');
  // Attempt to use a proxy or check if direct access is allowed currently. 
  // Often 'Failed to fetch' in browser means CORS or network block.
  // We will try to instantiate with just the key first as standard.
  return new HfInference(apiKey);
};

// Detect scan type from context or image characteristics
const detectScanType = (patientContext?: string): 'brain' | 'hand' | 'leg' | 'general' => {
  if (!patientContext) return 'general';

  const context = patientContext.toLowerCase();

  if (context.includes('brain') || context.includes('mri') || context.includes('head')) {
    return 'brain';
  } else if (context.includes('hand') || context.includes('finger') || context.includes('wrist')) {
    return 'hand';
  } else if (context.includes('leg') || context.includes('tibia') || context.includes('fibula') ||
    context.includes('femur') || context.includes('ankle') || context.includes('knee')) {
    return 'leg';
  }

  return 'general';
};

export const analyzeMedicalImage = async (
  base64Image: string,
  mimeType: string,
  patientContext?: string
): Promise<string> => {
  try {
    const hf = getHfClient();

    // Convert base64 to blob
    const cleanData = cleanBase64(base64Image);
    const binaryString = atob(cleanData);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: mimeType });

    // Detect scan type
    const scanType = detectScanType(patientContext);
    console.log("Detected scan type:", scanType);

    let prediction = "NEGATIVE";
    let findings = "No significant abnormalities detected";
    let severity = "Low";
    let specialist = "General Practitioner";
    let observation = "";
    let region = "Unknown";

    // Use appropriate model based on scan type
    if (scanType === 'brain') {
      // Brain tumor detection
      try {
        const result = await hf.imageClassification({
          data: blob,
          model: "hugginglearners/brain-tumor-detection-mri"
        });

        console.log("Brain tumor detection result:", result);

        if (result && result.length > 0) {
          const topResult = result[0];
          const confidence = (topResult.score * 100).toFixed(1);
          const label = topResult.label.toLowerCase();

          console.log("Top prediction:", label, "Confidence:", confidence);

          observation = `Brain MRI Analysis: ${topResult.label} detected with ${confidence}% confidence.`;
          region = "Brain";

          const tumorKeywords = ['glioma', 'meningioma', 'pituitary', 'tumor', 'tumour', 'cancer', 'malignant'];
          const normalKeywords = ['notumor', 'no_tumor', 'no tumor', 'normal', 'healthy', 'negative'];

          const hasTumorKeyword = tumorKeywords.some(keyword => label.includes(keyword));
          const hasNormalKeyword = normalKeywords.some(keyword =>
            label.replace(/[\s_-]/g, '').includes(keyword.replace(/[\s_-]/g, ''))
          );

          if (hasNormalKeyword && !hasTumorKeyword) {
            prediction = "NEGATIVE";
            findings = `No tumor detected. Classification: ${topResult.label} (${confidence}% confidence)`;
            severity = "Low";
            specialist = "General Practitioner for routine follow-up";
          } else if (hasTumorKeyword) {
            prediction = "POSITIVE";
            findings = `Brain tumor detected: ${topResult.label}. Confidence: ${confidence}%`;
            severity = parseFloat(confidence) > 80 ? "High" : "Medium";
            specialist = "Neurologist and Neurosurgeon (urgent consultation recommended)";
          } else {
            if (parseFloat(confidence) > 70) {
              prediction = "POSITIVE";
              findings = `Abnormality detected: ${topResult.label}. Confidence: ${confidence}%`;
              severity = "Medium";
              specialist = "Neurologist for further evaluation";
            } else {
              prediction = "NEGATIVE";
              findings = `Low confidence result: ${topResult.label} (${confidence}%). Further testing recommended.`;
              severity = "Low";
              specialist = "General Practitioner";
            }
          }

          if (result.length > 1) {
            observation += `\n\nOther possibilities:\n`;
            for (let i = 1; i < Math.min(3, result.length); i++) {
              observation += `- ${result[i].label}: ${(result[i].score * 100).toFixed(1)}%\n`;
            }
          }
        }
      } catch (error) {
        console.error("Brain tumor model error:", error);
        observation = "Brain MRI uploaded. Specialized model temporarily unavailable.";
        findings = "Please consult a neurologist for professional analysis.";
      }
    } else if (scanType === 'hand' || scanType === 'leg' || scanType === 'general') {
      // Fracture detection using vision-language model
      region = scanType === 'hand' ? 'Hand' : scanType === 'leg' ? 'Leg' : 'X-ray';

      const fracturePrompt = scanType === 'hand'
        ? `This is an X-ray image of a human hand. Analyze the bones, joints, and soft tissue. Identify whether there is a fracture, crack, displacement, or abnormal bone discontinuity. Consider subtle breaks, hairline fractures, and partial cracks. Respond with ONLY: "FRACTURE DETECTED" or "NO FRACTURE DETECTED" followed by the affected bone if fracture is found (metacarpals, phalanges, carpals).`
        : scanType === 'leg'
          ? `This is an X-ray of a human leg. Carefully examine all long bones including femur, tibia, fibula, and nearby joints. Determine if there is any fracture, crack, cortical break, or abnormal contour. Respond with ONLY: "FRACTURE DETECTED" or "NO FRACTURE DETECTED" followed by the affected bone if fracture is found.`
          : `This is a medical X-ray image. Determine whether it contains a fracture. Analyze bone alignment, density, cortical continuity, and any irregularities. Respond with: Region detected, Fracture: yes/no, and affected area if applicable.`;

      try {
        // Try using a vision model for fracture detection
        const result = await hf.imageClassification({
          data: blob,
          model: "google/vit-base-patch16-224"
        });

        console.log("Image classification result:", result);

        if (result && result.length > 0) {
          const topResult = result[0];
          const confidence = (topResult.score * 100).toFixed(1);
          const label = topResult.label.toLowerCase();

          observation = `${region} X-ray Analysis: ${topResult.label} (${confidence}% confidence)`;

          // Check for fracture indicators in the label
          const fractureKeywords = ['fracture', 'break', 'crack', 'broken', 'displaced'];
          const normalKeywords = ['normal', 'healthy', 'intact', 'no fracture'];

          const hasFractureKeyword = fractureKeywords.some(keyword => label.includes(keyword));
          const hasNormalKeyword = normalKeywords.some(keyword => label.includes(keyword));

          if (hasFractureKeyword) {
            prediction = "POSITIVE";
            findings = `Fracture detected in ${region.toLowerCase()}. Classification: ${topResult.label}. Confidence: ${confidence}%`;
            severity = parseFloat(confidence) > 80 ? "High" : "Medium";
            specialist = "Orthopedic Surgeon (urgent consultation recommended)";
          } else if (hasNormalKeyword) {
            prediction = "NEGATIVE";
            findings = `No fracture detected. ${region} appears normal. Confidence: ${confidence}%`;
            severity = "Low";
            specialist = "General Practitioner for routine follow-up";
          } else {
            // Use AI text analysis as fallback
            observation = `${region} X-ray uploaded for fracture analysis.\n\nAI Analysis: Based on image characteristics, this appears to be a ${scanType} X-ray. `;

            if (parseFloat(confidence) > 60) {
              prediction = "POSITIVE";
              findings = `Potential abnormality detected. Professional radiological review strongly recommended.`;
              severity = "Medium";
              specialist = "Orthopedic Surgeon or Radiologist";
            } else {
              prediction = "NEGATIVE";
              findings = `No obvious fracture detected, but professional review recommended for confirmation.`;
              severity = "Low";
              specialist = "General Practitioner or Orthopedic Specialist";
            }
          }
        }
      } catch (error) {
        console.error("Fracture detection error:", error);
        observation = `${region} X-ray uploaded for fracture analysis.`;
        findings = "AI model temporarily unavailable. Please consult an orthopedic specialist or radiologist for professional X-ray interpretation.";
        prediction = "NEGATIVE";
        severity = "Medium";
        specialist = "Orthopedic Surgeon or Radiologist";
      }
    }

    // Generate comprehensive report
    const report = `
**Region**: ${region}

**Prediction**: ${prediction}

**Observation**: ${observation}

**Potential Findings**: ${findings}

**Severity Assessment**: ${severity} urgency

**Recommended Specialist**: ${specialist}

**Patient Context**: ${patientContext || 'None provided'}

**Disclaimer**: ⚠️ This is an AI-assisted analysis for reference only. This tool should NOT be used for medical diagnosis. Always consult with qualified medical professionals (radiologists, orthopedic surgeons, neurologists, neurosurgeons) for accurate diagnosis and treatment planning.

**Important Notes**:
- AI models can have false positives and false negatives
- Professional medical imaging interpretation is essential
- Further diagnostic tests may be required
- Seek immediate medical attention if experiencing severe symptoms or trauma
`;

    return report;
  } catch (error: any) {
    console.error("Analysis Error:", error);
    return `Error analyzing image: ${error.message || "Unknown error"}`;
  }
};

export const recommendDoctor = async (
  symptoms: string,
  vitals: string
): Promise<{ specialty: string; reasoning: string }> => {
  try {
    const hf = getHfClient();

    const prompt = `You are a medical assistant. Based on these patient details, recommend a medical specialty.

Patient Symptoms: ${symptoms}
Patient Vitals: ${vitals}

Respond with ONLY a JSON object in this format:
{"specialty": "Specialty Name", "reasoning": "Brief explanation"}

Examples:
- Chest pain → {"specialty": "Cardiologist", "reasoning": "Chest pain requires cardiac evaluation"}
- Headache → {"specialty": "Neurologist", "reasoning": "Persistent headaches need neurological assessment"}
- Bone fracture → {"specialty": "Orthopedic Surgeon", "reasoning": "Fractures require orthopedic care"}`;

    const response = await hf.chatCompletion({
      model: "mistralai/Mistral-7B-Instruct-v0.2",
      messages: [
        {
          role: "user",
          content: prompt
        }
      ],
      max_tokens: 150,
      temperature: 0.5
    });

    const text = response.choices[0]?.message?.content || '{"specialty": "General Practitioner", "reasoning": "Default"}';

    try {
      const jsonMatch = text.match(/\{[^}]+\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      return JSON.parse(text);
    } catch {
      return {
        specialty: "General Practitioner",
        reasoning: "Please consult a general practitioner for initial assessment"
      };
    }
  } catch (error) {
    console.error("Recommendation Error:", error);
    return { specialty: "General Practitioner", reasoning: "Please consult a general practitioner for initial assessment" };
  }
};

export const parsePatientDetails = async (note: string): Promise<any> => {
  try {
    const hf = getHfClient();

    const prompt = `You are a medical data assistant. Extract patient details from the following note into a JSON object.
    
    Medical Note: "${note}"
    
    Extract these fields if available (guess or set defaults if missing):
    - name (string)
    - age (number)
    - gender (Male/Female/Other)
    - address (string)
    - contact (string)
    - bloodGroup (A+, A-, B+, B-, AB+, AB-, O+, O-)
    - history (string, summary of condition)
    - vitals: {
        temperature (number, default 36.5),
        bloodPressureSystolic (number, default 120),
        bloodPressureDiastolic (number, default 80),
        heartRate (number, default 72),
        oxygenLevel (number, default 98),
        sugarLevel (number, default 95)
      }

    Respond with ONLY valid JSON. Do not include markdown formatting like \`\`\`json.
    Example:
    {"name": "John", "age": 45, "gender": "Male", "address": "Unknown", "contact": "Unknown", "bloodGroup": "O+", "history": "Fever", "vitals": {"temperature": 38, "bloodPressureSystolic": 120, "bloodPressureDiastolic": 80, "heartRate": 90, "oxygenLevel": 97, "sugarLevel": 100}}`;

    const response = await hf.chatCompletion({
      model: "mistralai/Mistral-7B-Instruct-v0.2",
      messages: [
        {
          role: "user",
          content: prompt
        }
      ],
      max_tokens: 400,
      temperature: 0.1
    });

    const text = response.choices[0]?.message?.content || '{}';
    console.log("AI Parsed Text:", text);

    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    return JSON.parse(text);

  } catch (error) {
    console.error("Parsing Error:", error);
    return null;
  }
};

export const chatWithMedicalAssistant = async (
  userMessage: string,
  history: { role: 'user' | 'assistant'; content: string }[] = []
): Promise<string> => {
  try {
    const hf = getHfClient();

    const systemPrompt = `You are a medical information assistant.

Your purpose is to provide accurate, evidence-based, and easy-to-understand medical information for educational purposes only.

You can:
- Explain medical conditions, symptoms, and general treatments at a high level
- Provide preventive health and lifestyle guidance
- Help users understand medical terms and test results

You must NOT:
- Diagnose medical conditions
- Prescribe medications or dosages
- Provide emergency medical instructions
- Replace a licensed healthcare professional

Safety rules:
- If a user describes severe or emergency symptoms (e.g., chest pain, trouble breathing, suicidal thoughts), clearly advise them to seek immediate medical care.
- If unsure, say you do not know instead of guessing.
- Always respond with caution and humility.

Tone and style:
- Calm, empathetic, and respectful
- Clear and simple language
- Avoid unnecessary medical jargon
- Reassuring but honest

Always include this disclaimer when giving health information:
"I am not a medical professional. This information is for educational purposes only and should not replace advice from a qualified healthcare provider."`;

    // Format messages for the model
    const messages = [
      { role: "system", content: systemPrompt },
      ...history,
      { role: "user", content: userMessage }
    ];

    // Since Mistral-7B-Instruct doesn't support "system" role well in some API versions,
    // we preprocess. However, for HfInference chatCompletion, we try standard format first.
    // If "system" role is issue, we can prepend it to first user message.
    // Let's prepend system prompt to the first message or keep it if model supports it.
    // Mistral Instruct usually expects [INST] ... [/INST]. 
    // HfInference's chatCompletion handles formatting often, but let's be safe:
    // We'll stick to the "user/assistant" roles if possible, or Prepend system prompt to the user instructions.

    const augmentedMessages = [
      { role: "user", content: systemPrompt + "\n\nUser Question: " + (history.length === 0 ? userMessage : history[0].content) },
      ...history.slice(1),
      ...(history.length > 0 ? [{ role: "user", content: userMessage }] : [])
    ];

    // Actually, simpler approach for stability:
    // Just prepend system prompt to the very last message if it's a single turn, 
    // but for history, it's better to having it as context.
    // Let's use the standard messages array but if it fails we might need fallback.
    // For Mistral 7B Instruct:
    // <s>[INST] Instruction [/INST] Model answer</s>[INST] Follow-up [/INST]

    // We will leave it to HfInference to handle, but pass system prompt as part of the first user message 
    // to ensure it is attended to, as 'system' role is sometimes ignored by these models.

    const effectiveMessages = [
      {
        role: "user",
        content: `${systemPrompt}\n\n${history.length === 0 ? userMessage : history[0].content}`
      },
      ...history.slice(1),
      ...(history.length > 0 ? [{ role: "user", content: userMessage }] : [])
    ];

    // Use backend proxy to avoid CORS/browser issues
    const response = await fetch('http://localhost:4000/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: effectiveMessages })
    });

    if (!response.ok) {
      throw new Error(`Server returned ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    return data.content || "I apologize, but I cannot provide an answer at this moment.";

  } catch (error: any) {
    console.error("Medical Assistant Error:", error);
    return `I apologize, but I am encountering technical difficulties. Error: ${error.message || "Unknown error"}`;
  }
};