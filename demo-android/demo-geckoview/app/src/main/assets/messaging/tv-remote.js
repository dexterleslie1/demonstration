(function () {
    if (window.__tvRemoteInjected) {
        return;
    }
    window.__tvRemoteInjected = true;

    var style = document.createElement("style");
    style.textContent = [
        "button:focus {",
        "  outline: 3px solid #f0c36a;",
        "  outline-offset: 3px;",
        "}"
    ].join("\n");
    (document.documentElement || document.head).appendChild(style);

    function lobbyView() {
        return document.getElementById("lobby-view");
    }

    function lobbyVisible() {
        var lobby = lobbyView();
        return !!lobby && !lobby.classList.contains("hidden");
    }

    function visibleButtons(root) {
        if (!root) {
            return [];
        }
        return Array.prototype.slice.call(root.querySelectorAll("button")).filter(function (button) {
            return !button.disabled && button.offsetParent !== null;
        });
    }

    function lobbyButtons() {
        return visibleButtons(lobbyView());
    }

    function focusLobbyButton(index) {
        var buttons = lobbyButtons();
        if (!buttons.length) {
            return null;
        }
        var next = ((index % buttons.length) + buttons.length) % buttons.length;
        buttons[next].focus();
        return buttons[next];
    }

    function focusedLobbyIndex() {
        var buttons = lobbyButtons();
        var active = document.activeElement;
        for (var i = 0; i < buttons.length; i++) {
            if (buttons[i] === active) {
                return i;
            }
        }
        return -1;
    }

    function ensureLobbyFocus() {
        if (!lobbyVisible()) {
            return;
        }
        if (focusedLobbyIndex() < 0) {
            focusLobbyButton(0);
        }
    }

    function isArrowKey(event) {
        var key = event.key || "";
        var code = event.keyCode || event.which || 0;
        return key === "ArrowLeft" || key === "ArrowRight" || key === "ArrowUp" || key === "ArrowDown"
            || key === "Left" || key === "Right" || key === "Up" || key === "Down"
            || code === 37 || code === 38 || code === 39 || code === 40;
    }

    function isConfirmKey(event) {
        var key = event.key || "";
        var code = event.keyCode || event.which || 0;
        return key === "Enter" || key === "NumpadEnter" || key === " " || key === "Select" || key === "Accept"
            || code === 13 || code === 23 || code === 66;
    }

    function moveLobbyFocus(event) {
        var buttons = lobbyButtons();
        if (!buttons.length) {
            return;
        }
        var index = focusedLobbyIndex();
        if (index < 0) {
            index = 0;
        }
        var key = event.key || "";
        var code = event.keyCode || event.which || 0;
        var forward = key === "ArrowRight" || key === "ArrowDown" || key === "Right" || key === "Down"
            || code === 39 || code === 40;
        focusLobbyButton(forward ? index + 1 : index - 1);
    }

    function flightOverlayVisible() {
        var overlay = document.getElementById("flight-overlay");
        return !!overlay && !overlay.classList.contains("hidden") && overlay.offsetParent !== null;
    }

    function activateFocusedControl() {
        if (lobbyVisible()) {
            var index = focusedLobbyIndex();
            var button = index >= 0 ? lobbyButtons()[index] : focusLobbyButton(0);
            if (button) {
                button.click();
            }
            return true;
        }

        var active = document.activeElement;
        if (active && active.tagName === "BUTTON" && !active.disabled && active.offsetParent !== null) {
            active.click();
            return true;
        }

        // 进入飞机游戏后，确认键用于点击“开始游戏”
        if (flightOverlayVisible()) {
            var startButton = document.getElementById("flight-start-btn");
            if (startButton && !startButton.disabled) {
                startButton.focus();
                startButton.click();
                return true;
            }
        }
        return false;
    }

    window.addEventListener("keydown", function (event) {
        if (lobbyVisible() && isArrowKey(event)) {
            event.preventDefault();
            event.stopPropagation();
            moveLobbyFocus(event);
            return;
        }
        if (!isConfirmKey(event)) {
            return;
        }
        if (event.repeat) {
            if (lobbyVisible() || flightOverlayVisible()) {
                event.preventDefault();
                event.stopPropagation();
            }
            return;
        }
        if (activateFocusedControl()) {
            event.preventDefault();
            event.stopPropagation();
        }
    }, true);

    function startWatching() {
        ensureLobbyFocus();
        var observer = new MutationObserver(function () {
            ensureLobbyFocus();
        });
        observer.observe(document.documentElement, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ["class"]
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", startWatching);
    } else {
        startWatching();
    }
})();
