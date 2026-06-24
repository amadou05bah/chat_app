'use strict';

var usernamePage = document.querySelector('#username-page');
var chatPage = document.querySelector('#chat-page');
var usernameForm = document.querySelector('#usernameForm');
var messageForm = document.querySelector('#messageForm');
var messageInput = document.querySelector('#message');
var messageArea = document.querySelector('#messageArea');
var connectingElement = document.querySelector('.connecting');

var registerForm = document.querySelector('#registerForm');
var linkToRegister = document.querySelector('#linkToRegister');
var linkToLogin = document.querySelector('#linkToLogin');
var authStatus = document.querySelector('#auth-status');

var stompClient = null;
var currentSubscription = null;
var username = null;
var currentUserId = null;
var currentRoomId = 1;

var globalUsersList = [];
var showUsersList = false;

var colors = [
    '#2196F3', '#32c787', '#00BCD4', '#ff5652',
    '#ffc107', '#ff85af', '#FF9800', '#39bbb0'
];

function injectTestSidebar(usersList, roomsList = []) {
    var existingLeft = document.querySelector('#test-sidebar-left');
    if (existingLeft) existingLeft.remove();
    var existingRight = document.querySelector('#test-sidebar-right');
    if (existingRight) existingRight.remove();

    var dashboardLayout = document.querySelector('.dashboard-layout');

    var sidebarLeft = document.createElement('div');
    sidebarLeft.id = 'test-sidebar-left';
    sidebarLeft.className = 'sidebar';

    var roomsLi = '<li><button class="room-btn active" onclick="switchRoom(1, \'Room Générale\')">Room Générale</button></li>';

    if (Array.isArray(roomsList)) {
        roomsList.forEach(room => {
            try {
                if (room) {
                    var roomId = room.id || room.roomId || room.idRoom;
                    var roomName = room.name || "";

                    if (roomId && roomId !== 1 && roomId !== '1') {
                        if (!room.isGroup) {
                            var matchedIds = roomName.match(/\d+/g);
                            if (matchedIds && matchedIds.length >= 2) {
                                var recipientId = matchedIds.find(id => id != currentUserId);
                                var recipientUser = usersList.find(u => (u.id || u.userId) == recipientId);

                                if (recipientUser && recipientUser.username) {
                                    roomName = recipientUser.username;
                                } else {
                                    var backupName = sessionStorage.getItem('user-name-' + recipientId);
                                    roomName = backupName || "Utilisateur " + recipientId;
                                }
                            } else {
                                if (roomName === "Discussion Privée" || roomName.startsWith("DM-") || !roomName) {
                                    roomName = "Chat Privé";
                                }
                            }
                        }
                        var activeClass = (roomId == currentRoomId) ? "room-btn active" : "room-btn";
                        roomsLi += `<li><button class="${activeClass}" onclick="switchRoom(${roomId}, '${roomName.replace(/'/g, "\\'")}')">${roomName}</button></li>`;
                    }
                }
            } catch (e) {
                console.error("Erreur parsing salon ignorée :", e);
            }
        });
    }

    sidebarLeft.innerHTML = `
        <div class="sidebar-section">
            <h3>Salons & Groupes</h3>
            <ul class="sidebar-list">${roomsLi}</ul>
        </div>
    `;

    var sidebarRight = document.createElement('div');
    sidebarRight.id = 'test-sidebar-right';
    sidebarRight.className = 'sidebar';

    var usersLi = '';
    if (Array.isArray(usersList)) {
        usersList.forEach(user => {
            try {
                if (user && user.username !== username) {
                    var userId = user.id || user.userId;
                    if (userId) {
                        sessionStorage.setItem('user-name-' + userId, user.username);
                        usersLi += `<li><button class="user-btn" onclick="triggerInbox(${userId})">${user.username}</button></li>`;
                    }
                }
            } catch (e) {
                console.error("Erreur parsing utilisateur ignoré :", e);
            }
        });
    }

    var displayStyle = showUsersList ? 'block' : 'none';
    var buttonText = showUsersList ? 'Masquer la liste' : 'Voir les utilisateurs';

    sidebarRight.innerHTML = `
        <div class="sidebar-section">
            <h3>Actions</h3>
            <button class="action-btn primary" onclick="triggerGroupCreation()">+ Créer Groupe</button>
            <button class="action-btn secondary" onclick="toggleUsersList()">${buttonText}</button>
        </div>
        <div id="users-list-section" class="sidebar-section" style="display: ${displayStyle};">
            <h3>Membres</h3>
            <ul class="sidebar-list">${usersLi || '<li class="empty-msg">Aucun autre utilisateur</li>'}</ul>
        </div>
    `;

    dashboardLayout.insertBefore(sidebarLeft, dashboardLayout.firstChild);
    dashboardLayout.appendChild(sidebarRight);
}

window.toggleUsersList = function() {
    showUsersList = !showUsersList;
    injectTestSidebar(globalUsersList, JSON.parse(sessionStorage.getItem('last-rooms-list') || '[]'));
};

function refreshSidebar() {
    Promise.all([
        fetch('/public/user/all', { credentials: 'include' }).then(res => res.json()),
        fetch('/api/v1/rooms/all', { credentials: 'include' }).then(res => res.json()).catch(() => [])
    ])
        .then(([usersData, roomsData]) => {
            globalUsersList = Array.isArray(usersData) ? usersData : Object.values(usersData);
            var roomsArray = Array.isArray(roomsData) ? roomsData : Object.values(roomsData);
            sessionStorage.setItem('last-rooms-list', JSON.stringify(roomsArray));
            injectTestSidebar(globalUsersList, roomsArray);
        })
        .catch(err => console.error("Erreur lors du rafraîchissement de la sidebar:", err));
}

function connect(event) {
    event.preventDefault();

    var usernameInput = document.querySelector('#name').value.trim();
    var passwordInput = document.querySelector('#pwd').value.trim();

    if(usernameInput && passwordInput) {
        var userDTO = { login: usernameInput, pwd: passwordInput };

        fetch('/public/user/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify(userDTO)
        })
            .then(response => {
                if(response.ok) {
                    username = usernameInput;
                    sessionStorage.setItem('chat-username', username);

                    usernamePage.classList.add('hidden');
                    chatPage.classList.remove('hidden');

                    Promise.all([
                        fetch('/public/user/all', { credentials: 'include' }).then(res => res.json()),
                        fetch('/api/v1/rooms/all', { credentials: 'include' }).then(res => res.json()).catch(() => [])
                    ])
                        .then(([usersData, roomsData]) => {
                            globalUsersList = Array.isArray(usersData) ? usersData : Object.values(usersData);
                            var roomsArray = Array.isArray(roomsData) ? roomsData : Object.values(roomsData);

                            var me = globalUsersList.find(u => u && u.username === username);
                            if (me) {
                                currentUserId = me.id;
                            } else {
                                currentUserId = 1;
                            }

                            sessionStorage.setItem('last-rooms-list', JSON.stringify(roomsArray));
                            injectTestSidebar(globalUsersList, roomsArray);
                            loadChatHistory(currentRoomId);
                            initWebSocket();
                        })
                        .catch(err => console.error("Erreur initialisation données chat:", err));
                } else {
                    alert("Identifiants incorrects ou session déjà active.");
                }
            })
            .catch(error => {
                console.error(error);
                alert("Impossible de contacter le serveur d'authentification.");
            });
    }
}

window.uploadFile = function(inputElement) {
    var file = inputElement.files[0];
    if (!file) return;

    var formData = new FormData();
    formData.append("file", file);

    fetch('/api/v1/rooms/upload', {
        method: 'POST',
        body: formData
    })
        .then(res => res.json())
        .then(data => {
            if (data.fileUrl && stompClient) {
                var chatMessage = {
                    sender: username,
                    content: data.fileUrl,
                    type: 'CHAT',
                    roomId: currentRoomId
                };
                stompClient.send("/app/chat.sendMessage/" + currentRoomId, {}, JSON.stringify(chatMessage));
            }
        })
        .catch(err => console.error("Erreur lors de l'upload :", err));
};

function triggerGroupCreation() {
    var name = prompt("Nom du nouveau groupe :");
    if (name && name.trim() !== "") {
        createGroup(name.trim(), currentUserId);
    }
}

function triggerInbox(targetUserId) {
    openInbox(currentUserId, targetUserId);
}

linkToRegister.addEventListener('click', function(e) {
    e.preventDefault();
    usernameForm.style.display = 'none';
    registerForm.style.display = 'block';
    authStatus.style.display = 'none';
});

linkToLogin.addEventListener('click', function(e) {
    e.preventDefault();
    registerForm.style.display = 'none';
    usernameForm.style.display = 'block';
    authStatus.style.display = 'none';
});

function showStatus(message, color) {
    authStatus.textContent = message;
    authStatus.style.color = color;
    authStatus.style.backgroundColor = color == "green" ? "rgba(40, 167, 69, 0.1)" : "rgba(220, 53, 69, 0.1)";
    authStatus.style.display = 'block';
}

function register(event) {
    event.preventDefault();

    var regUsername = document.querySelector('#reg-name').value.trim();
    var regPassword = document.querySelector('#reg-pwd').value.trim();

    if(regUsername && regPassword) {
        var userDTO = { login: regUsername, pwd: regPassword };

        fetch('/public/user/new', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(userDTO)
        })
            .then(response => {
                if(response.ok) {
                    showStatus("Compte créé avec succès ! Connectez-vous.", "green");
                    registerForm.style.display = 'none';
                    usernameForm.style.display = 'block';
                    document.querySelector('#name').value = regUsername;
                } else {
                    showStatus("Erreur : Ce nom d'utilisateur est déjà pris.", "red");
                }
            })
            .catch(error => {
                console.error(error);
                showStatus("Impossible de contacter le serveur.", "red");
            });
    }
}

function loadChatHistory(roomId) {
    if (!roomId || roomId === 'undefined') return;

    fetch(`/private/rooms/${roomId}/messages`, {
        method: 'GET',
        credentials: 'include'
    })
        .then(response => {
            if (response.ok) return response.json();
            return [];
        })
        .then(messages => {
            messageArea.innerHTML = '';
            if (Array.isArray(messages)) {
                messages.forEach(message => {
                    var payload = { body: JSON.stringify(message) };
                    onMessageReceived(payload);
                });
            }
        })
        .catch(error => console.warn("Erreur historique ignorée :", error));
}

function initWebSocket() {
    var socket = new SockJS('/ws');
    stompClient = Stomp.over(socket);
    stompClient.connect({}, onConnected, onError);
}

function onConnected() {
    switchRoom(currentRoomId, "Room Générale");
    connectingElement.classList.add('hidden');
}

window.switchRoom = function(newRoomId, customRoomName) {
    if (!newRoomId || newRoomId === 'undefined') return;

    currentRoomId = newRoomId;

    var headerTitle = document.querySelector('.chat-header h2');
    if (headerTitle && customRoomName) {
        headerTitle.textContent = customRoomName;
    }

    if (currentSubscription) {
        currentSubscription.unsubscribe();
    }

    loadChatHistory(currentRoomId);
    currentSubscription = stompClient.subscribe('/topic/room/' + currentRoomId, onMessageReceived);

    stompClient.send("/app/chat.addUser",
        {},
        JSON.stringify({sender: username, type: 'JOIN', roomId: currentRoomId})
    );

    document.querySelectorAll('.room-btn').forEach(btn => {
        btn.classList.remove('active');
    });
};

function createGroup(groupName, creatorId) {
    var formData = new URLSearchParams();
    formData.append('name', groupName);
    formData.append('creatorId', creatorId);

    fetch('/api/v1/rooms/group', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: formData
    })
        .then(response => response.json())
        .then(room => {
            refreshSidebar();
            var targetRoomId = room.id || room.roomId || room.idRoom;
            window.switchRoom(targetRoomId, groupName);
        })
        .catch(error => console.error("Erreur création groupe:", error));
}

function openInbox(userOneId, userTwoId) {
    var targetUser = globalUsersList.find(u => u.id == userTwoId);
    var targetName = targetUser ? targetUser.username : "Chat Privé";

    var formData = new URLSearchParams();
    formData.append('userOneId', userOneId);
    formData.append('userTwoId', userTwoId);

    fetch('/api/v1/rooms/inbox', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: formData
    })
        .then(response => response.json())
        .then(room => {
            refreshSidebar();
            var targetRoomId = room.id || room.roomId || room.idRoom;
            window.switchRoom(targetRoomId, targetName);
        })
        .catch(error => console.error("Erreur ouverture inbox:", error));
}

function onError(error) {
    connectingElement.textContent = 'Could not connect to WebSocket server.';
    connectingElement.style.color = 'red';
    connectingElement.classList.remove('hidden');
}

function sendMessage(event) {
    event.preventDefault();
    var messageContent = messageInput.value.trim();

    if(messageContent && stompClient) {
        var chatMessage = {
            sender: username,
            content: messageContent,
            type: 'CHAT',
            roomId: currentRoomId
        };
        stompClient.send("/app/chat.sendMessage/" + currentRoomId, {}, JSON.stringify(chatMessage));
        messageInput.value = '';
    }
}

function onMessageReceived(payload) {
    var message = JSON.parse(payload.body);
    var messageElement = document.createElement('li');

    if(message.type === 'JOIN') {
        messageElement.className = 'event-message';
        message.content = (message.sender || "Anonyme") + ' a rejoint le salon';
    } else if (message.type === 'LEAVE') {
        messageElement.className = 'event-message';
        message.content = (message.sender || "Anonyme") + ' a quitté le salon';
    } else {
        messageElement.className = 'chat-message';
        if(message.sender === username) {
            messageElement.classList.add('me');
        }

        var avatarElement = document.createElement('i');
        var senderName = message.sender || "Anonyme";
        avatarElement.appendChild(document.createTextNode(senderName[0].toUpperCase()));
        avatarElement.style['background-color'] = getAvatarColor(senderName);
        messageElement.appendChild(avatarElement);

        var usernameElement = document.createElement('span');
        usernameElement.appendChild(document.createTextNode(senderName));
        messageElement.appendChild(usernameElement);
    }

    var textElement = document.createElement('p');

    if (message.content && message.content.startsWith('/uploads/')) {
        var fileExtension = message.content.split('.').pop().toLowerCase();
        var isImage = ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(fileExtension);

        var rawName = message.content.split('/').pop();
        var originalFileName = rawName;

        if (rawName.indexOf('_') !== -1) {
            originalFileName = rawName.substring(rawName.indexOf('_') + 1);
        }
        if (!originalFileName) {
            originalFileName = "Document." + fileExtension;
        }

        if (isImage) {
            var img = document.createElement('img');
            img.src = message.content;
            img.style.width = '80px';
            img.style.height = '80px';
            img.style.objectFit = 'cover';
            img.style.borderRadius = '12px';
            img.style.display = 'block';
            img.style.marginTop = '6px';
            img.style.cursor = 'pointer';
            img.style.border = '1px solid #e5e7eb';
            img.style.transition = 'transform 0.15s ease, box-shadow 0.15s ease';

            img.onmouseenter = function() {
                img.style.transform = 'scale(1.05)';
                img.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)';
            };
            img.onmouseleave = function() {
                img.style.transform = 'scale(1)';
                img.style.boxShadow = 'none';
            };
            img.onclick = function() { window.open(message.content, '_blank'); };

            textElement.appendChild(img);
        } else {
            var isMe = message.sender === username;

            var fileCard = document.createElement('a');
            fileCard.href = message.content;
            fileCard.target = '_blank';
            if (!['pdf', 'txt'].includes(fileExtension)) {
                fileCard.setAttribute('download', '');
            }

            // Correction de la boîte pour s'aligner sur ta capture
            fileCard.style.display = 'inline-flex'; // Permet de garder une taille ajustée au contenu
            fileCard.style.alignItems = 'center';
            fileCard.style.gap = '14px';
            fileCard.style.padding = '12px 16px';
            fileCard.style.marginTop = '6px';
            fileCard.style.borderRadius = '16px';
            fileCard.style.textDecoration = 'none';
            fileCard.style.width = '280px';
            fileCard.style.border = '1px solid ' + (isMe ? '#e5e7eb' : 'rgba(0,0,0,0.06)');
            fileCard.style.backgroundColor = isMe ? '#f9fafb' : '#ffffff';
            fileCard.style.boxShadow = '0 2px 8px rgba(0,0,0,0.02)';
            fileCard.style.transition = 'transform 0.1s ease';

            fileCard.onmouseenter = function() { fileCard.style.transform = 'scale(1.01)'; };
            fileCard.onmouseleave = function() { fileCard.style.transform = 'scale(1)'; };

            var iconBadge = document.createElement('div');
            iconBadge.style.width = '40px';
            iconBadge.style.height = '40px';
            iconBadge.style.borderRadius = '12px';
            iconBadge.style.display = 'flex';
            iconBadge.style.justifyContent = 'center';
            iconBadge.style.alignItems = 'center';
            iconBadge.style.flexShrink = '0';

            if (fileExtension === 'pdf') {
                iconBadge.style.backgroundColor = '#ffebee';
                iconBadge.innerHTML = `
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="22" height="22" fill="#ff3333">
                        <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-9.5 8.5c0 .83-.67 1.5-1.5 1.5H7v1.5H5.5V9H8c.83 0 1.5.67 1.5 1.5v1zm5 2c0 .83-.67 1.5-1.5 1.5h-2.5V9H13c.83 0 1.5.67 1.5 1.5v3zm4.5-3.5H17v1h1.5V12H17v2h-1.5V9H19v1.5zM8 11.5v-1H7v1h1zm4.5 2v-3h-1v3h1z"/>
                    </svg>
                `;
            } else {
                var iconBg = '#f3f4f6';
                var iconText = '📄';
                if (['doc', 'docx'].includes(fileExtension)) { iconBg = '#e3f2fd'; iconText = '📝'; }
                if (['xls', 'xlsx'].includes(fileExtension)) { iconBg = '#e8f5e9'; iconText = '📊'; }
                if (['zip', 'rar', '7z'].includes(fileExtension)) { iconBg = '#fff3e0'; iconText = '📦'; }

                iconBadge.style.backgroundColor = iconBg;
                iconBadge.style.fontSize = '20px';
                iconBadge.textContent = iconText;
            }

            // CONTENEUR TEXTE AVEC LARGEUR BLOCK FORCÉE
            var infoContainer = document.createElement('div');
            infoContainer.style.display = 'flex';
            infoContainer.style.flexDirection = 'column';
            infoContainer.style.overflow = 'hidden';
            infoContainer.style.textAlign = 'left';

            var nameSpan = document.createElement('span');
            nameSpan.textContent = originalFileName;
            nameSpan.style.display = 'block';
            nameSpan.style.fontSize = '14px';
            nameSpan.style.fontWeight = '600';
            nameSpan.style.color = '#1f2937'; // Couleur foncée forcée pour être visible
            nameSpan.style.whiteSpace = 'nowrap';
            nameSpan.style.overflow = 'hidden';
            nameSpan.style.textOverflow = 'ellipsis';
            nameSpan.style.width = '190px'; // Empêche le texte de sortir de la carte blanche

            var metaSpan = document.createElement('span');
            metaSpan.textContent = fileExtension.toUpperCase() + ' • Télécharger';
            metaSpan.style.display = 'block';
            metaSpan.style.fontSize = '12px';
            metaSpan.style.color = '#ff5722'; // Ton orange d'action
            metaSpan.style.marginTop = '2px';
            metaSpan.style.fontWeight = '500';

            infoContainer.appendChild(nameSpan);
            infoContainer.appendChild(metaSpan);

            fileCard.appendChild(iconBadge);
            fileCard.appendChild(infoContainer);
            textElement.appendChild(fileCard);

            // Annulation complète des styles restrictifs de la bulle parent <p>
            textElement.style.padding = '0';
            textElement.style.background = 'transparent';
            textElement.style.border = 'none';
            textElement.style.boxShadow = 'none';
        }
    } else {
        textElement.appendChild(document.createTextNode(message.content));
    }

    messageElement.appendChild(textElement);
    messageArea.appendChild(messageElement);
    messageArea.scrollTop = messageArea.scrollHeight;
}

function getAvatarColor(messageSender) {
    var hash = 0;
    for (var i = 0; i < messageSender.length; i++) {
        hash = 31 * hash + messageSender.charCodeAt(i);
    }
    return colors[Math.abs(hash % colors.length)];
}

usernameForm.addEventListener('submit', connect, true);
registerForm.addEventListener('submit', register, true);
messageForm.addEventListener('submit', sendMessage, true);