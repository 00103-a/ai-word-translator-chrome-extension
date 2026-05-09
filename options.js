document.addEventListener("DOMContentLoaded", () => {
    chrome.storage.local.get(["platform", "apiKey", "customUrl", "customModel"], (res) => {
        if (res.platform) {
            document.getElementById("platform").value = res.platform;
        }
        if (res.apiKey) {
            document.getElementById("apiKey").value = res.apiKey;
        }
        if (res.customUrl) {
            document.getElementById("customUrl").value = res.customUrl;
        }
        if (res.customModel) {
            document.getElementById("customModel").value = res.customModel;
        }
        toggleCustomFields();
    });
});

document.getElementById("platform").addEventListener("change", () => {
    toggleCustomFields();
});

function toggleCustomFields() {
    const platform = document.getElementById("platform").value;
    const customFields = document.getElementById("customFields");
    if (platform === "custom") {
        customFields.classList.remove("hidden");
    } else {
        customFields.classList.add("hidden");
    }
}

document.getElementById("save").onclick = () => {
    const platform = document.getElementById("platform").value;
    const apiKey = document.getElementById("apiKey").value.trim();
    const customUrl = document.getElementById("customUrl").value.trim();
    const customModel = document.getElementById("customModel").value.trim();

    chrome.storage.local.set({
        platform: platform,
        apiKey: apiKey,
        customUrl: customUrl,
        customModel: customModel
    }, () => {
        document.getElementById("status").innerText = "已保存";
    });
};
