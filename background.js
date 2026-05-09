const SYSTEM_PROMPT = "把内容翻译成中文";

// 各平台默认配置
const PLATFORM_CONFIG = {
    deepseek: {
        url: "https://api.deepseek.com/chat/completions",
        model: "deepseek-chat",
        format: "openai"
    },
    openai: {
        url: "https://api.openai.com/v1/chat/completions",
        model: "gpt-4o-mini",
        format: "openai"
    },
    claude: {
        url: "https://api.anthropic.com/v1/messages",
        model: "claude-haiku-4-5-20251001",
        format: "claude"
    },
    gemini: {
        url: "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent",
        model: "gemini-2.0-flash",
        format: "gemini"
    }
};

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {

    chrome.storage.local.get(["platform", "apiKey", "customUrl", "customModel"], async (res) => {
        const platform = res.platform || "deepseek";
        const apiKey = res.apiKey;

        if (!apiKey) {
            sendResponse("请先在设置中填写 API Key");
            return;
        }

        try {
            let result;

            switch (platform) {
                case "deepseek":
                case "openai":
                    result = await translateOpenAI(
                        PLATFORM_CONFIG[platform].url,
                        apiKey,
                        PLATFORM_CONFIG[platform].model,
                        msg.text
                    );
                    break;

                case "claude":
                    result = await translateClaude(apiKey, msg.text);
                    break;

                case "gemini":
                    result = await translateGemini(apiKey, msg.text);
                    break;

                case "custom":
                    const url = res.customUrl;
                    const model = res.customModel || "gpt-4o-mini";
                    if (!url) {
                        sendResponse("请先在设置中填写自定义 API 地址");
                        return;
                    }
                    result = await translateOpenAI(url, apiKey, model, msg.text);
                    break;

                default:
                    result = await translateOpenAI(
                        PLATFORM_CONFIG.deepseek.url,
                        apiKey,
                        PLATFORM_CONFIG.deepseek.model,
                        msg.text
                    );
            }

            sendResponse(result);

        } catch (err) {
            sendResponse("请求失败：" + err.message);
        }
    });

    return true;
});

// OpenAI 兼容格式 (DeepSeek / OpenAI / 自定义)
async function translateOpenAI(url, apiKey, model, text) {
    const response = await fetch(url, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + apiKey
        },
        body: JSON.stringify({
            model: model,
            messages: [
                { role: "system", content: SYSTEM_PROMPT },
                { role: "user", content: text }
            ]
        })
    });

    const data = await response.json();

    if (!data.choices) {
        throw new Error("API返回异常：" + JSON.stringify(data));
    }

    return data.choices[0].message.content;
}

// Claude (Anthropic) 格式
async function translateClaude(apiKey, text) {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "x-api-key": apiKey,
            "anthropic-version": "2023-06-01"
        },
        body: JSON.stringify({
            model: "claude-haiku-4-5-20251001",
            max_tokens: 1024,
            system: SYSTEM_PROMPT,
            messages: [
                { role: "user", content: text }
            ]
        })
    });

    const data = await response.json();

    if (!data.content) {
        throw new Error("API返回异常：" + JSON.stringify(data));
    }

    return data.content[0].text;
}

// Gemini 格式
async function translateGemini(apiKey, text) {
    const url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=" + apiKey;

    const response = await fetch(url, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            contents: [
                {
                    parts: [{ text: text }]
                }
            ],
            systemInstruction: {
                parts: [{ text: SYSTEM_PROMPT }]
            }
        })
    });

    const data = await response.json();

    if (!data.candidates) {
        throw new Error("API返回异常：" + JSON.stringify(data));
    }

    return data.candidates[0].content.parts[0].text;
}
