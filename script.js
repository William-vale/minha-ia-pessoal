let historico = [];

window.onload = () => {
    document.getElementById("apiUrl").value = localStorage.getItem("fapi_url") || "";
    document.getElementById("apiKey").value = localStorage.getItem("fapi_key") || "";
    if (!localStorage.getItem("fapi_url")) toggleConfig();
};

function autoResize(el) {
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 160) + "px";
}

function toggleConfig() {
    const cfg = document.getElementById("config");
    cfg.style.display = cfg.style.display === "flex" ? "none" : "flex";
}

function salvarConfig() {
    // Remove barras no final e evita duplicação caso você cole o link já com /v1
    const url = document.getElementById("apiUrl").value.trim().replace(/\/v1\/?$/, "").replace(/\/$/, "");
    const key = document.getElementById("apiKey").value.trim();
    localStorage.setItem("fapi_url", url);
    localStorage.setItem("fapi_key", key);
    document.getElementById("apiUrl").value = url;
    toggleConfig();
}

function limparChat() {
    historico = [];
    document.getElementById("chat").innerHTML = `
        <div id="welcome" class="welcome">
          <div class="welcome-icon">✨</div>
          <h2>Como posso ajudar hoje?</h2>
          <p>Conectado ao FreeLLMAPI com roteamento inteligente.</p>
        </div>`;
}

function renderizarTexto(texto) {
    if (typeof marked !== "undefined") {
        return marked.parse(texto);
    }
    return texto.replace(/\n/g, "<br>");
}

async function enviar() {
    const url = localStorage.getItem("fapi_url");
    const key = localStorage.getItem("fapi_key");
    if (!url || !key) return toggleConfig();

    const input = document.getElementById("prompt");
    const texto = input.value.trim();
    if (!texto) return;

    const welcome = document.getElementById("welcome");
    if (welcome) welcome.remove();

    adicionarMensagem(texto, "user");
    historico.push({ role: "user", content: texto });
    input.value = "";
    input.style.height = "auto";

    const loadingId = adicionarMensagem("Pensando...", "bot");

    try {
        const res = await fetch(`${url}/v1/chat/completions`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${key}`
            },
            body: JSON.stringify({
                model: "auto",
                messages: historico
            })
        });

        const dados = await res.json();
        if (!res.ok) throw new Error(dados.error?.message || "Erro na API");

        const resposta = dados.choices[0].message.content;
        historico.push({ role: "assistant", content: resposta });
        atualizarMensagem(loadingId, resposta);
    } catch (erro) {
        atualizarMensagem(loadingId, `**Erro:** ${erro.message}. Verifique se o servidor está ativo.`);
    }
}

function adicionarMensagem(texto, tipo) {
    const chat = document.getElementById("chat");
    const row = document.createElement("div");
    const id = "msg-" + Date.now();
    row.id = id;
    row.className = `msg-row ${tipo}`;

    if (tipo === "user") {
        row.innerHTML = `<div class="bubble user-bubble">${texto.replace(/\n/g, "<br>")}</div>`;
    } else {
        row.innerHTML = `
          <div class="avatar">✨</div>
          <div class="bubble bot-bubble">${renderizarTexto(texto)}</div>`;
    }

    chat.appendChild(row);
    chat.scrollTop = chat.scrollHeight;
    return id;
}

function atualizarMensagem(id, markdownTexto) {
    const row = document.getElementById(id);
    const bubble = row.querySelector(".bot-bubble");
    bubble.innerHTML = renderizarTexto(markdownTexto);

    if (typeof hljs !== "undefined") {
        bubble.querySelectorAll("pre code").forEach((bloco) => hljs.highlightElement(bloco));
    }

    const chat = document.getElementById("chat");
    chat.scrollTop = chat.scrollHeight;
}

function adicionarMensagem(texto, tipo) {
    const chat = document.getElementById("chat");
    const row = document.createElement("div");
    // Garante um ID único mesmo em cliques rápidos
    const id = "msg-" + Date.now() + "-" + Math.random().toString(36).substring(2, 7);
    row.id = id;
    row.className = `msg-row ${tipo}`;

    if (tipo === "user") {
        row.innerHTML = `<div class="bubble user-bubble">${texto.replace(/\n/g, "<br>")}</div>`;
    } else {
        row.innerHTML = `
      <div class="avatar">✨</div>
      <div class="bubble bot-bubble">${marked.parse(texto)}</div>`;
    }

    chat.appendChild(row);
    chat.scrollTop = chat.scrollHeight;
    return id;
}

function atualizarMensagem(id, markdownTexto) {
    const row = document.getElementById(id);
    if (!row) return; // Evita o erro caso o chat tenha sido limpo antes da resposta chegar
    const bubble = row.querySelector(".bot-bubble");
    if (bubble) {
        bubble.innerHTML = marked.parse(markdownTexto);
        bubble.querySelectorAll("pre code").forEach((bloco) => hljs.highlightElement(bloco));
    }
    const chat = document.getElementById("chat");
    chat.scrollTop = chat.scrollHeight;
}
