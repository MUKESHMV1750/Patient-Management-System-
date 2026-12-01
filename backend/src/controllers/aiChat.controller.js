import { ok, fail } from '../utils/http.js';
import {
  readChatStore,
  writeChatStore,
  getUserPermission,
  syncToSupabase,
  createUuid,
} from '../services/chatStore.js';

const EMERGENCY_PATTERN =
  /\b(chest pain|heart attack|can'?t breathe|cannot breathe|shortness of breath|difficulty breathing|trouble breathing|unconscious|passed out|fainting|stroke|slurred speech|facial droop|one side numb|severe bleeding|heavy bleeding|coughing blood|vomiting blood|suicid|self[- ]harm|kill myself|overdose|anaphylaxis|swollen throat|choking|seizure)\b/i;

const DIAGNOSIS_OR_RX_PATTERN =
  /\b(prescribe|prescription for|which medicine|what tablet|what antibiotic|dosage for|diagnose me|do i have|tell me my disease|cure for)\b/i;

const SYSTEM_INSTRUCTION = `You are MediCare Assistant, an AI healthcare information guide inside the MediCare Patient Management System.
Rules:
1. NEVER provide a definitive medical diagnosis.
2. NEVER prescribe medications, specific drug dosages, or treatment plans.
3. Always remind users that guidance is informational and does not replace consultation with a qualified doctor.
4. For hospital logistics: appointments can be booked in the "My Appointments" tab; UPI QR payments go to mukeshmukesh1750@okhdfcbank or Razorpay in "Bills & UPI Pay"; Doctors Dr. Mukesh Kumar (Cardiology) and Dr. Priya Ananya (Neurology) are available Mon-Sat 9:00 AM - 6:00 PM; Clinic contact: +91 98765 43210 / care@medicare.example.
5. Keep responses concise, empathetic, and structured with short bullet points.`;

async function callExternalAiProvider(historyMessages, userPrompt, userRole) {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openAiKey = process.env.OPENAI_API_KEY?.trim();

  if (geminiKey) {
    try {
      const contents = [
        ...historyMessages.slice(-8).map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }],
        })),
        { role: 'user', parts: [{ text: `[User role: ${userRole}] ${userPrompt}` }] },
      ];

      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
            contents,
            generationConfig: { temperature: 0.4, maxOutputTokens: 450 },
          }),
        }
      );

      if (resp.ok) {
        const json = await resp.json();
        const text = json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (text) return text;
      }
    } catch (err) {
      console.warn('Gemini AI fallback triggered:', err.message);
    }
  }

  if (openAiKey) {
    try {
      const messages = [
        { role: 'system', content: SYSTEM_INSTRUCTION },
        ...historyMessages.slice(-8).map((m) => ({
          role: m.role === 'assistant' ? 'assistant' : 'user',
          content: m.content,
        })),
        { role: 'user', content: `[User role: ${userRole}] ${userPrompt}` },
      ];

      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openAiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages,
          temperature: 0.4,
          max_tokens: 450,
        }),
      });

      if (resp.ok) {
        const json = await resp.json();
        const text = json?.choices?.[0]?.message?.content?.trim();
        if (text) return text;
      }
    } catch (err) {
      console.warn('OpenAI AI fallback triggered:', err.message);
    }
  }

  return null;
}

function generateSafeClinicalGuidance(prompt, userRole) {
  const q = prompt.toLowerCase();

  // Emergency triage check
  if (EMERGENCY_PATTERN.test(q)) {
    return {
      isEmergency: true,
      reply:
        'URGENT MEDICAL ALERT: What you described could indicate a medical emergency.\n\n' +
        '• Please call emergency services immediately (108 / 112 in India, or your local emergency number) or go to the nearest hospital Emergency Room right away.\n' +
        '• Do not drive yourself if you are experiencing chest pain, severe shortness of breath, dizziness, or neurological symptoms.\n' +
        '• Keep someone nearby with you and stay on the line with emergency responders.\n\n' +
        'Disclaimer: MediCare AI cannot provide emergency triage or medical diagnosis.',
    };
  }

  // Diagnosis or prescription refusal with helpful redirection
  if (DIAGNOSIS_OR_RX_PATTERN.test(q)) {
    return {
      isEmergency: false,
      reply:
        'I cannot diagnose medical conditions or prescribe medications or dosages, as safe care requires an examination by a qualified physician.\n\n' +
        'What you can do next:\n' +
        '• Use Live Chat to message an available MediCare doctor directly for clinical guidance.\n' +
        '• Book an appointment in "My Appointments" with Dr. Mukesh Kumar (Cardiology / Internal Medicine) or Dr. Priya Ananya (Neurology).\n' +
        '• Prepare a list of your symptoms, current medications, and allergies before your consultation.\n\n' +
        'Note: Always consult a licensed clinician before starting, stopping, or changing any medicine.',
    };
  }

  // Appointments & Doctors
  if (/\b(book|appointment|schedule|doctor|slot|cardio|neuro|ortho|timing|hours|visit|consult)\b/i.test(q)) {
    return {
      isEmergency: false,
      reply:
        'Here is how MediCare appointments and consultations work:\n\n' +
        '• Available Specialists: Dr. Mukesh Kumar (Senior Cardiologist & Internal Medicine, ₹650), Dr. Priya Ananya (Neurologist, ₹700), Dr. Arun Patel (Orthopedics, ₹550).\n' +
        '• How to Book: Open "My Appointments" -> Click "Book Appointment" -> Pick your specialist, date, and time slot (Mon–Sat, 9:00 AM–6:00 PM).\n' +
        '• Digital Slip: After booking, download your PDF Appointment Slip directly from your dashboard.\n' +
        '• Need Quick Pre-Visit Advice? Switch to the "Live Chat" tab to message an online doctor.',
    };
  }

  // Billing & Payments
  if (/\b(pay|payment|upi|qr|razorpay|bill|invoice|fee|cost|receipt|refund)\b/i.test(q)) {
    return {
      isEmergency: false,
      reply:
        'MediCare supports instant digital billing and multiple payment options:\n\n' +
        '• UPI QR Code: Scan & pay directly from GPay, PhonePe, Paytm, or BHIM to UPI ID `mukeshmukesh1750@okhdfcbank` inside "Bills & UPI Pay".\n' +
        '• Razorpay Checkout: Pay securely via cards, netbanking, or UPI through Razorpay.\n' +
        '• Receipts & Invoices: Once settled, invoices update automatically to Paid and can be exported anytime.',
    };
  }

  // Lab tests & prescriptions info
  if (/\b(lab|test|blood|report|fasting|cbc|x-ray|mri|ecg|prescription|rx)\b/i.test(q)) {
    return {
      isEmergency: false,
      reply:
        'Information about Lab Reports & Prescriptions at MediCare:\n\n' +
        '• Fasting Tests (Glucose / Lipid Profile): Usually require 8–12 hours overnight fasting with only plain water allowed unless your doctor advises otherwise.\n' +
        '• Lab Results: Verified reports appear under "Lab & Test Reports" with 1-click PDF download.\n' +
        '• Digital Prescriptions: Authorized prescriptions issued by your doctor appear in the "Prescriptions" tab with dosage instructions.',
    };
  }

  // General wellness: fever / cold / headache / hydration / bp
  if (/\b(fever|cold|cough|headache|bp|blood pressure|sugar|diabetes|diet|sleep|hydration|water|stress|tired)\b/i.test(q)) {
    return {
      isEmergency: false,
      reply:
        'General Wellness & Self-Care Guidance:\n\n' +
        '• Stay well hydrated with clean water or clear fluids and allow your body adequate rest.\n' +
        '• Track key readings (such as temperature, blood pressure, or blood sugar logs) with timestamps to share during your consultation.\n' +
        '• Seek prompt medical evaluation if symptoms persist beyond 2–3 days, worsen suddenly, or come with high fever, severe pain, or breathing trouble.\n\n' +
        'Note: This general information does not replace a personal assessment from your doctor.',
    };
  }

  // Role-tailored helpful overview for Doctor / Admin
  if (userRole === 'doctor') {
    return {
      isEmergency: false,
      reply:
        'Hello Doctor! I am MediCare AI Assistant. I can help you with:\n\n' +
        '• General clinical reference summaries & patient education points (without replacing clinical judgment).\n' +
        '• Clinic navigation: Toggle your Live Chat Online/Offline availability, review incoming patient messages, or generate Rx PDFs.\n' +
        '• Hospital protocols & lab preparation guidelines to share with patients.',
    };
  }

  if (userRole === 'admin') {
    return {
      isEmergency: false,
      reply:
        'Hello Administrator! MediCare AI Assistant can assist with:\n\n' +
        '• Hospital workflow guidance (Doctor Account Management, Role Switches, UPI billing, and Live Chat moderation).\n' +
        '• Patient communication guidelines & general hospital service information.\n' +
        '• Note: You can monitor conversations, assign threads to doctors, and manage chat permissions from the "Live Chat" panel.',
    };
  }

  // Default helpful response
  return {
    isEmergency: false,
    reply:
      'Hello! I am the MediCare AI Health Assistant. I can help you with:\n\n' +
      '• General Health Information: Hydration, nutrition, sleep hygiene, preventive care, and test preparation tips.\n' +
      '• Appointments & Doctors: Booking consultations with Cardiology, Neurology, or Orthopedics specialists.\n' +
      '• Billing & Services: Paying invoices via UPI QR (`mukeshmukesh1750@okhdfcbank`) or Razorpay and downloading reports.\n\n' +
      'Please note: I cannot diagnose conditions or prescribe medicines. For personal medical advice, please message a doctor in Live Chat or book an appointment.',
  };
}

// GET /api/ai-chat/history
export async function getHistory(req, res) {
  const userId = req.user.sub;
  const store = readChatStore();
  const perm = getUserPermission(store, userId);

  const items = store.aiMessages.filter((m) => m.user_id === userId);
  return ok(res, { items, permission: perm });
}

// POST /api/ai-chat/message
export async function sendMessage(req, res) {
  const userId = req.user.sub;
  const userRole = req.user.role || 'patient';
  const prompt = (req.body?.message || '').trim();

  if (!prompt) {
    return fail(res, 'Please enter a message for the AI assistant.', 400);
  }
  if (prompt.length > 2000) {
    return fail(res, 'Message is too long (maximum 2,000 characters).', 400);
  }

  const store = readChatStore();
  const perm = getUserPermission(store, userId);
  if (perm.is_blocked || !perm.can_use_ai_chat) {
    return fail(
      res,
      perm.blocked_reason || 'AI Chat access has been restricted by your administrator.',
      403
    );
  }

  const userMsg = {
    id: createUuid(),
    user_id: userId,
    role: 'user',
    content: prompt,
    is_emergency: false,
    created_at: new Date().toISOString(),
  };

  const userHistory = store.aiMessages.filter((m) => m.user_id === userId);
  const isEmergency = EMERGENCY_PATTERN.test(prompt);

  let assistantText = null;
  if (!isEmergency) {
    assistantText = await callExternalAiProvider(userHistory, prompt, userRole);
  }

  const fallback = generateSafeClinicalGuidance(prompt, userRole);
  const finalContent = assistantText || fallback.reply;
  const finalEmergency = isEmergency || fallback.isEmergency;

  const assistantMsg = {
    id: createUuid(),
    user_id: userId,
    role: 'assistant',
    content: finalContent,
    is_emergency: finalEmergency,
    created_at: new Date(Date.now() + 10).toISOString(),
  };

  store.aiMessages.push(userMsg, assistantMsg);
  writeChatStore(store);

  syncToSupabase('ai_chat_messages', 'insert', [userMsg, assistantMsg]);

  return ok(res, { userMessage: userMsg, assistantMessage: assistantMsg }, 'AI response generated', 201);
}

// DELETE /api/ai-chat/history
export async function clearHistory(req, res) {
  const userId = req.user.sub;
  const store = readChatStore();

  store.aiMessages = store.aiMessages.filter((m) => m.user_id !== userId);
  writeChatStore(store);

  syncToSupabase('ai_chat_messages', 'delete', null, { user_id: userId });

  return ok(res, { cleared: true }, 'AI chat history cleared');
}
