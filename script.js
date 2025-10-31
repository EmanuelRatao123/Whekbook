document.addEventListener('DOMContentLoaded', () => {
    // --- Elementos da UI ---
    // Menu e Painéis
    const mainMenuBtn = document.getElementById('mainMenuBtn');
    const mainMenu = document.getElementById('mainMenu');
    const panels = document.querySelectorAll('.panel');

    // Webhook Sender
    const webhookUrlInput = document.getElementById('webhookUrl');
    const addWebhookBtn = document.getElementById('addWebhookBtn');
    const webhookSelectorContainer = document.getElementById('webhookSelectorContainer');
    const webhookSelector = document.getElementById('webhookSelector');
    const removeWebhookBtn = document.getElementById('removeWebhookBtn');
    const configPanel = document.getElementById('configPanel');
    const messageContentInput = document.getElementById('messageContent');
    const useEmbedCheckbox = document.getElementById('useEmbed');
    const embedConfigDiv = document.getElementById('embedConfig');
    const embedTitleInput = document.getElementById('embedTitle');
    const embedDescriptionInput = document.getElementById('embedDescription');
    const embedColorPicker = document.getElementById('embedColorPicker');
    const embedColorInput = document.getElementById('embedColor');
    const embedAuthorNameInput = document.getElementById('embedAuthorName');
    const embedAuthorIconInput = document.getElementById('embedAuthorIcon');
    const embedImageUrlInput = document.getElementById('embedImageUrl');
    const embedThumbnailUrlInput = document.getElementById('embedThumbnailUrl');
    const embedFooterTextInput = document.getElementById('embedFooterText');
    const embedFooterIconInput = document.getElementById('embedFooterIcon');
    const sendMessageButton = document.getElementById('sendMessage');
    const statusMessageDiv = document.getElementById('statusMessage');
    const historyPanel = document.getElementById('historyPanel');
    const messageHistoryList = document.getElementById('messageHistoryList');

    // --- Estado da aplicação ---
    let currentWebhookUrl = '';
    let savedWebhooks = [];
    let messageHistory = [];
    let editingMessageId = null; // Guarda o ID da mensagem que está sendo editada

    // Função para mostrar mensagens de status
    function showStatus(message, type) {
        statusMessageDiv.textContent = message;
        statusMessageDiv.className = `status-message show ${type}`;
        setTimeout(() => {
            statusMessageDiv.classList.remove('show');
        }, 5000); // Mensagem desaparece após 5 segundos
    }

    // Valida se uma string é uma URL válida (não precisa ser exportada)
    function isValidUrl(string) {
        if (!string) return false;
        try {
            new URL(string);
            return true;
        } catch (_) {
            return false;
        }
    }

    // Valida se a URL é um webhook do Discord
    function isValidDiscordWebhookUrl(url) {
        try {
            const urlObj = new URL(url);
            // Verifica se o hostname é discord.com ou discordapp.com e se o path começa com /api/webhooks/
            return (urlObj.hostname === 'discord.com' || urlObj.hostname === 'discordapp.com') && urlObj.pathname.startsWith('/api/webhooks/');
        } catch (e) {
            return false;
        }
    }

    // --- Gerenciamento do Menu e Painéis ---
    mainMenuBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        mainMenu.classList.toggle('hidden');
    });

    // Fecha o menu se clicar fora dele
    document.addEventListener('click', () => {
        if (!mainMenu.classList.contains('hidden')) {
            mainMenu.classList.add('hidden');
        }
    });

    // Lógica para trocar de painel
    mainMenu.addEventListener('click', (e) => {
        if (e.target.tagName === 'A' && e.target.dataset.panel) {
            e.preventDefault();
            const panelId = e.target.dataset.panel;
            
            // Esconde todos os painéis
            panels.forEach(panel => panel.classList.add('hidden'));

            // Mostra o painel selecionado
            const panelToShow = document.getElementById(panelId);
            if (panelToShow) panelToShow.classList.remove('hidden');
        }
    });

    // --- Gerenciamento de Webhooks ---

    // Carrega webhooks salvos do localStorage
    function loadWebhooks() {
        const webhooksFromStorage = localStorage.getItem('savedWebhooks');
        if (webhooksFromStorage) {
            savedWebhooks = JSON.parse(webhooksFromStorage);
            updateWebhookSelector();
        }
    }

    // Salva os webhooks no localStorage
    function saveWebhooks() {
        localStorage.setItem('savedWebhooks', JSON.stringify(savedWebhooks));
    }

    // Atualiza o <select> com os webhooks salvos
    function updateWebhookSelector() {
        webhookSelector.innerHTML = ''; // Limpa opções existentes
        if (savedWebhooks.length > 0) {
            savedWebhooks.forEach(webhook => {
                const option = document.createElement('option');
                option.value = webhook.url;
                option.textContent = `${webhook.name} (ID: ...${webhook.id.slice(-4)})`;
                webhookSelector.appendChild(option);
            });
            webhookSelectorContainer.classList.remove('hidden');
            // Seleciona o primeiro por padrão e mostra o painel
            webhookSelector.dispatchEvent(new Event('change'));
        } else {
            webhookSelectorContainer.classList.add('hidden');
            configPanel.classList.add('hidden');
        }
    }

    // Adiciona um novo webhook
    addWebhookBtn.addEventListener('click', async () => {
        const url = webhookUrlInput.value.trim();
        if (!isValidDiscordWebhookUrl(url)) {
            showStatus('Por favor, insira uma URL de Webhook do Discord válida.', 'error');
            return;
        }
        if (savedWebhooks.some(wh => wh.url === url)) {
            showStatus('Este webhook já foi adicionado.', 'error');
            return;
        }

        addWebhookBtn.disabled = true;
        addWebhookBtn.textContent = 'Verificando...';

        try {
            // Busca informações do webhook (nome, avatar, id)
            const response = await fetch(url);
            if (!response.ok) throw new Error(`Não foi possível buscar informações do webhook. Status: ${response.status}`);
            
            const data = await response.json();
            const newWebhook = {
                id: data.id,
                name: data.name,
                avatar: data.avatar,
                url: url
            };

            savedWebhooks.push(newWebhook);
            saveWebhooks();
            updateWebhookSelector();
            webhookSelector.value = url; // Seleciona o webhook recém-adicionado
            webhookSelector.dispatchEvent(new Event('change')); // Dispara o evento para mostrar o painel
            webhookUrlInput.value = ''; // Limpa o campo de input
            showStatus(`Webhook "${data.name}" adicionado com sucesso!`, 'success');
        } catch (error) {
            showStatus(`Erro ao adicionar webhook: ${error.message}`, 'error');
        } finally {
            addWebhookBtn.disabled = false;
            addWebhookBtn.textContent = 'Adicionar Webhook';
        }
    });

    // Remove o webhook selecionado
    removeWebhookBtn.addEventListener('click', () => {
        const selectedUrl = webhookSelector.value;
        if (!selectedUrl) return;

        savedWebhooks = savedWebhooks.filter(wh => wh.url !== selectedUrl);
        saveWebhooks();
        updateWebhookSelector();
        showStatus('Webhook removido com sucesso.', 'success');

        if (savedWebhooks.length === 0) {
            configPanel.classList.add('hidden');
            currentWebhookUrl = '';
        }
    });

    // Evento ao mudar o webhook selecionado no <select>
    webhookSelector.addEventListener('change', () => {
        currentWebhookUrl = webhookSelector.value;
        if (currentWebhookUrl) {
            configPanel.classList.remove('hidden');
        } else {
            historyPanel.classList.add('hidden');
            configPanel.classList.add('hidden');
        }
    });
    
    // Evento para alternar a visibilidade das configurações de embed
    useEmbedCheckbox.addEventListener('change', () => {
        if (useEmbedCheckbox.checked) {
            embedConfigDiv.classList.remove('hidden');
        } else {
            embedConfigDiv.classList.add('hidden');
        }
    });

    // Sincronizar o color picker com o input de texto de cor
    embedColorPicker.addEventListener('input', () => {
        embedColorInput.value = embedColorPicker.value.toUpperCase();
    });

    embedColorInput.addEventListener('input', () => {
        // Validação básica de cor hexadecimal
        if (/^#([0-9A-F]{3}){1,2}$/i.test(embedColorInput.value)) {
            embedColorPicker.value = embedColorInput.value;
        }
    });

    // --- Gerenciamento do Histórico de Mensagens ---

    function loadMessageHistory() {
        const historyFromStorage = localStorage.getItem('messageHistory');
        if (historyFromStorage) {
            messageHistory = JSON.parse(historyFromStorage);
            updateMessageHistoryList();
        }
    }

    function saveMessageHistory() {
        // Limita o histórico às últimas 50 mensagens para não sobrecarregar o localStorage
        const limitedHistory = messageHistory.slice(-50);
        localStorage.setItem('messageHistory', JSON.stringify(limitedHistory));
    }

    function updateMessageHistoryList() {
        messageHistoryList.innerHTML = '';
        if (messageHistory.length > 0) {
            historyPanel.classList.remove('hidden');
            // Mostra as mensagens mais recentes primeiro
            [...messageHistory].reverse().forEach(msg => {
                const webhook = savedWebhooks.find(wh => wh.url === msg.webhookUrl);
                const webhookName = webhook ? webhook.name : 'Webhook Desconhecido';
                const contentPreview = msg.payload.content || msg.payload.embeds?.[0]?.title || 'Embed sem título';

                const li = document.createElement('li');
                li.innerHTML = `
                    <div class="message-info">
                        <div class="message-content">${contentPreview}</div>
                        <div class="message-webhook">Enviado para: ${webhookName}</div>
                    </div>
                    <div class="message-actions">
                        <button class="edit-btn">Editar</button>
                        <button class="delete-btn" style="background-color: #dc3545;">Excluir</button>
                    </div>
                `;

                li.querySelector('.edit-btn').addEventListener('click', () => populateFormForEdit(msg));
                li.querySelector('.delete-btn').addEventListener('click', () => deleteMessage(msg.messageId, msg.webhookUrl));

                messageHistoryList.appendChild(li);
            });
        } else {
            historyPanel.classList.add('hidden');
        }
    }

    function addMessageToHistory(messageId, webhookUrl, payload) {
        messageHistory.push({ messageId, webhookUrl, payload });
        saveMessageHistory();
        updateMessageHistoryList();
    }

    function populateFormForEdit(message) {
        // Rola a página para o topo para focar no formulário
        window.scrollTo({ top: 0, behavior: 'smooth' });

        editingMessageId = message.messageId;
        const { payload } = message;

        // Popula conteúdo principal
        messageContentInput.value = payload.content || '';

        // Popula embed
        const embed = payload.embeds?.[0];
        useEmbedCheckbox.checked = !!embed;
        embedConfigDiv.classList.toggle('hidden', !embed);

        embedTitleInput.value = embed?.title || '';
        embedDescriptionInput.value = embed?.description || '';
        const hexColor = embed?.color ? `#${embed.color.toString(16).padStart(6, '0')}`.toUpperCase() : '#4CAF50';
        embedColorInput.value = hexColor;
        embedColorPicker.value = hexColor.toLowerCase(); // Input color precisa de lowercase
        embedAuthorNameInput.value = embed?.author?.name || '';
        embedAuthorIconInput.value = embed?.author?.icon_url || '';
        embedImageUrlInput.value = embed?.image?.url || '';
        embedThumbnailUrlInput.value = embed?.thumbnail?.url || '';
        embedFooterTextInput.value = embed?.footer?.text || '';
        embedFooterIconInput.value = embed?.footer?.icon_url || '';

        // Muda o texto e a cor do botão
        sendMessageButton.textContent = 'Atualizar Mensagem';
        sendMessageButton.style.background = 'linear-gradient(45deg, #ffc107, #ff9800)';
        sendMessageButton.style.boxShadow = '0 0 10px rgba(255, 193, 7, 0.4)';
    }

    function resetForm() {
        editingMessageId = null;
        sendMessageButton.textContent = 'Enviar Mensagem';
        sendMessageButton.style.background = ''; // Volta à cor padrão do CSS
        sendMessageButton.style.boxShadow = '';
        // Reseta manualmente os campos para evitar problemas com `form.reset()`
        configPanel.querySelectorAll('input[type="text"], input[type="url"], textarea').forEach(input => input.value = '');
    }

    // Evento para enviar a mensagem
    sendMessageButton.addEventListener('click', async () => {
        sendMessageButton.disabled = true; // Desativa o botão para evitar cliques duplos
        sendMessageButton.textContent = editingMessageId ? 'Atualizando...' : 'Enviando...';

        if (!currentWebhookUrl) {
            // Esta verificação é uma segurança extra, mas a UI deve prevenir isso.
            sendMessageButton.disabled = false;
            sendMessageButton.textContent = 'Enviar Mensagem';
            showStatus('Por favor, conecte um Webhook primeiro.', 'error');
            return;
        }

        const payload = {};
        const messageContent = messageContentInput.value.trim();

        if (messageContent) {
            payload.content = messageContent;
        }

        if (useEmbedCheckbox.checked) {
            const embed = {};

            const embedTitle = embedTitleInput.value.trim();
            if (embedTitle) embed.title = embedTitle;

            const embedDescription = embedDescriptionInput.value.trim();
            if (embedDescription) embed.description = embedDescription;

            const embedColor = embedColorInput.value.trim();
            // Valida se a cor é um código hexadecimal válido antes de converter
            if (embedColor && /^#([0-9A-F]{3}){1,2}$/i.test(embedColor)) {
                // Discord espera um inteiro decimal para a cor
                // Convertemos de HEX para decimal
                const hexColor = embedColor.substring(1);
                embed.color = parseInt(hexColor, 16);
            } else if (embedColor) {
                showStatus(`Cor "${embedColor}" inválida. Use o formato hexadecimal (ex: #FF5733).`, 'error');
            }

            const embedAuthorName = embedAuthorNameInput.value.trim();
            const embedAuthorIcon = embedAuthorIconInput.value.trim();
            if (embedAuthorName || embedAuthorIcon) {
                embed.author = {};
                if (embedAuthorName) embed.author.name = embedAuthorName;
                if (embedAuthorIcon && isValidUrl(embedAuthorIcon)) embed.author.icon_url = embedAuthorIcon;
            }

            const embedImageUrl = embedImageUrlInput.value.trim();
            if (embedImageUrl && isValidUrl(embedImageUrl)) {
                embed.image = { url: embedImageUrl };
            }

            const embedThumbnailUrl = embedThumbnailUrlInput.value.trim();
            if (embedThumbnailUrl && isValidUrl(embedThumbnailUrl)) {
                embed.thumbnail = { url: embedThumbnailUrl };
            }

            const embedFooterText = embedFooterTextInput.value.trim();
            const embedFooterIcon = embedFooterIconInput.value.trim();
            if (embedFooterText || embedFooterIcon) {
                embed.footer = {};
                if (embedFooterText) embed.footer.text = embedFooterText;
                if (embedFooterIcon && isValidUrl(embedFooterIcon)) embed.footer.icon_url = embedFooterIcon;
            }

            // Adiciona um timestamp automático para embeds, se não houver outro conteúdo
            if (Object.keys(embed).length > 0) {
                 embed.timestamp = new Date().toISOString(); // Adiciona timestamp atual
            }

            if (Object.keys(embed).length > 0) { // Só adiciona embed se tiver algum conteúdo
                payload.embeds = [embed];
            }
        }

        // Se não há conteúdo de mensagem nem embeds, não há o que enviar
        if (!payload.content && (!payload.embeds || payload.embeds.length === 0)) {
            showStatus('A mensagem está vazia. Adicione conteúdo ou um embed.', 'error');
            sendMessageButton.disabled = false;
            sendMessageButton.textContent = 'Enviar Mensagem';
            return;
        }

        try {
            const url = editingMessageId
                ? `${currentWebhookUrl}/messages/${editingMessageId}`
                : `${currentWebhookUrl}?wait=true`; // wait=true para receber o ID da mensagem criada

            const response = await fetch(url, {
                method: editingMessageId ? 'PATCH' : 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload),
            });

            const responseData = await response.json();

            if (response.ok) {
                if (editingMessageId) {
                    showStatus('Mensagem atualizada com sucesso!', 'success');
                    // Atualiza o payload no histórico
                    const msgIndex = messageHistory.findIndex(m => m.messageId === editingMessageId);
                    if (msgIndex > -1) {
                        messageHistory[msgIndex].payload = payload;
                        saveMessageHistory();
                        updateMessageHistoryList();
                    }
                    resetForm();
                } else {
                    showStatus('Mensagem enviada com sucesso!', 'success');
                    addMessageToHistory(responseData.id, currentWebhookUrl, payload);
                }
            } else {
                showStatus(`Erro: ${response.status} - ${responseData.message || 'Erro desconhecido'}`, 'error');
            }
        } catch (error) {
            showStatus(`Erro de rede ou ao enviar: ${error.message}`, 'error');
        }
        finally {
            sendMessageButton.disabled = false; // Reativa o botão
            if (!editingMessageId) {
                sendMessageButton.textContent = 'Enviar Mensagem';
            } else {
                // Mantém o botão como "Atualizar" se a edição falhou, para o usuário tentar de novo
                sendMessageButton.textContent = 'Atualizar Mensagem';
            }
        }
    });

    async function deleteMessage(messageId, webhookUrl) {
        const url = `${webhookUrl}/messages/${messageId}`;
        try {
            const response = await fetch(url, { method: 'DELETE' });

            if (response.ok) {
                showStatus('Mensagem excluída com sucesso!', 'success');
                // Remove do histórico
                messageHistory = messageHistory.filter(msg => msg.messageId !== messageId);
                saveMessageHistory();
                updateMessageHistoryList();

                // Se a mensagem excluída era a que estava sendo editada, reseta o formulário
                if (editingMessageId === messageId) {
                    resetForm();
                }
            } else {
                const errorData = await response.json().catch(() => ({})); // Pega o erro ou um objeto vazio
                showStatus(`Erro ao excluir: ${response.status} - ${errorData.message || 'Verifique as permissões do webhook.'}`, 'error');
            }
        } catch (error) {
            showStatus(`Erro de rede ao excluir: ${error.message}`, 'error');
        }
    }

    // Inicialização: Carrega os webhooks salvos ao carregar a página
    loadWebhooks();
    loadMessageHistory();
});