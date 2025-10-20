# PodLinker - مساعد ذكي مسيحي أرثوذكسي

مساعد ذكي متخصص في التعليم المسيحي والإرشاد الروحي من منظور أرثوذكسي.

## المميزات

### الأسئلة المحلية
يحتوي النظام على مجموعة من الأسئلة الأساسية مع إجابات جاهزة لتقليل الحمل على API الذكاء الاصطناعي:

- **من أنت؟** - مين انت، انت مين، من تكون، انت من
- **من صانعك؟** - مين صانعك، من صنعك، مين صنعك، مين اللى صنعك  
- **ما اسمك؟** - اسمك ايه، اسمك ايش، ايه اسمك، شو اسمك
- **ما هدفك؟** - هدفك ايه، وش هدفك، ايه هدفك

### نظام البحث الذكي
- **تطبيع النص العربي**: تحويل الأحرف المتشابهة (أ، إ، آ → ا) وإزالة علامات الترقيم
- **البحث الضبابي**: استخدام خوارزمية Levenshtein Distance للعثور على أقرب تطابق
- **تحمل الأخطاء**: يتعامل مع الأخطاء الإملائية والاختلافات في الكتابة

### الذكاء الاصطناعي
للأسئلة غير المحلية، يستخدم النظام API خارجي للذكاء الاصطناعي مع prompt مخصص للسياق المسيحي الأرثوذكسي.

## التثبيت والتشغيل

### 1. تثبيت التبعيات
```bash
npm install
```

### 2. تكوين متغيرات البيئة
انسخ ملف `.env.example` إلى `.env` وأضف مفاتيح API الخاصة بك:

```bash
cp .env.example .env
```

ثم عدل الملف `.env`:
```env
AI_API_KEY=your_openai_api_key_here
AI_API_URL=https://api.openai.com/v1/chat/completions
AI_MODEL=gpt-3.5-turbo
```

### 3. تشغيل المشروع

#### وضع التطوير
```bash
npm run dev
```

#### وضع الإنتاج
```bash
npm run build
npm start
```

## تكوين APIs المختلفة

### OpenAI (الافتراضي)
```env
AI_API_KEY=your_openai_api_key_here
AI_API_URL=https://api.openai.com/v1/chat/completions
AI_MODEL=gpt-3.5-turbo
```

### Google Gemini
```env
AI_API_KEY=your_gemini_api_key_here
AI_API_URL=https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent
AI_MODEL=gemini-pro
```

### Anthropic Claude
```env
AI_API_KEY=your_claude_api_key_here
AI_API_URL=https://api.anthropic.com/v1/messages
AI_MODEL=claude-3-haiku-20240307
```

### Local AI (Ollama)
```env
AI_API_KEY=not_required_for_local
AI_API_URL=http://localhost:11434/v1/chat/completions
AI_MODEL=llama2
```

## البنية التقنية

- **Frontend**: React + TypeScript + Tailwind CSS
- **Backend**: Express.js + WebSocket
- **Database**: In-memory storage (يمكن تطويرها لاستخدام PostgreSQL)
- **AI Integration**: مرن لدعم APIs متعددة

## المساهمة

لإضافة أسئلة محلية جديدة، عدل الملف `server/routes.ts` في قسم `localQuestions`.

## الترخيص

MIT License
