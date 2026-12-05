/*
 * forge-neo-openpose-edit
 *
 * Adds an "Edit" button to the ControlNet preview of Forge Neo.
 * It opens the editor served by sd-webui-openpose-editor in a modal and
 * sends the edited pose back to ControlNet, using the same path as the
 * built-in "Upload JSON" feature (so no Python changes are needed).
 *
 * Requires: sd-webui-openpose-editor (fabiencomte fork, with dist/) installed.
 */
(function () {
    "use strict";

    const EDITOR_PATH = "/openpose_editor_index";
    const READY_TIMEOUT_MS = 8000;
    const MODAL_ID = "neo-openpose-edit-modal";
    const JSON_PREFIX = "data:application/json;base64,";

    function appRoot() {
        return typeof gradioApp === "function" ? gradioApp() : document;
    }

    function isPoseURL(value) {
        return typeof value === "string" && value.startsWith(JSON_PREFIX) && value.length > JSON_PREFIX.length;
    }

    function triggerInput(textarea) {
        if (typeof updateInput === "function") {
            updateInput(textarea);
            return;
        }
        textarea.dispatchEvent(new Event("input", { bubbles: true }));
    }

    function elementsOf(group) {
        const tab = group.closest(".tabitem") || group.closest("#controlnet") || appRoot();
        return {
            tab: tab,
            allowPreview: tab.querySelector(".cnet-allow-preview input"),
            controlGroup: group.querySelector(".cnet-generated-image-control-group"),
            downloadBox: group.querySelector(".cnet-download-pose"),
            downloadLink: group.querySelector(".cnet-download-pose a"),
            poseTextbox: group.querySelector(".cnet-pose-json textarea"),
            renderButton: group.querySelector(".cnet-render-pose"),
            inputImage: tab.querySelector(".cnet-input-image-group img.forge-image"),
        };
    }

    function currentPoseURL(group) {
        const els = elementsOf(group);
        if (!els.downloadBox || !els.downloadLink) return null;
        if (els.downloadBox.classList.contains("hidden")) return null;
        if (window.getComputedStyle(els.downloadBox).display === "none") return null;
        const href = els.downloadLink.getAttribute("href");
        return isPoseURL(href) ? href : null;
    }

    function imageToDataURL(img) {
        try {
            if (!img || !img.complete || !img.naturalWidth) return null;
            const canvas = document.createElement("canvas");
            canvas.width = img.naturalWidth;
            canvas.height = img.naturalHeight;
            canvas.getContext("2d").drawImage(img, 0, 0);
            return canvas.toDataURL("image/jpeg", 0.92);
        } catch (e) {
            return null; // background image is optional
        }
    }

    // Same sequence as the built-in "Upload JSON" handler of Forge Neo.
    function applyPose(group, poseURL) {
        const els = elementsOf(group);
        if (!els.poseTextbox || !els.renderButton) {
            console.error("[openpose-edit] ControlNet elements not found; cannot apply the pose.");
            return;
        }
        if (els.allowPreview && !els.allowPreview.checked) els.allowPreview.click();
        if (els.downloadLink) els.downloadLink.href = poseURL;
        els.poseTextbox.value = poseURL;
        triggerInput(els.poseTextbox);
        els.renderButton.click();
    }

    function openEditor(group) {
        if (document.getElementById(MODAL_ID)) return;

        const poseURL = currentPoseURL(group);
        if (!poseURL) return;

        const els = elementsOf(group);
        const imageURL = imageToDataURL(els.inputImage);
        const origin = window.location.origin;
        const modalId = "neo-cnet-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

        const overlay = document.createElement("div");
        overlay.id = MODAL_ID;

        const panel = document.createElement("div");
        panel.className = "neo-openpose-edit-panel";

        const closeButton = document.createElement("button");
        closeButton.type = "button";
        closeButton.className = "neo-openpose-edit-close";
        closeButton.textContent = "\u00d7";
        closeButton.title = "Close";

        const notice = document.createElement("div");
        notice.className = "neo-openpose-edit-notice";
        notice.textContent = "Loading editor...";

        const iframe = document.createElement("iframe");
        iframe.title = "OpenPose Editor";

        panel.append(iframe, closeButton, notice);
        overlay.append(panel);

        let timer = null;

        function close() {
            window.removeEventListener("message", onMessage);
            document.removeEventListener("keydown", onKeyDown, true);
            if (timer !== null) clearTimeout(timer);
            overlay.remove();
        }

        function onKeyDown(event) {
            if (event.key === "Escape") {
                event.stopPropagation();
                close();
            }
        }

        function onMessage(event) {
            if (event.source !== iframe.contentWindow || event.origin !== origin) return;
            const data = event.data;
            if (data === null || typeof data !== "object") return;

            if (data.ready === true) {
                if (timer !== null) clearTimeout(timer);
                notice.remove();
                const message = { modalId: modalId, poseURL: poseURL };
                if (imageURL) message.imageURL = imageURL;
                iframe.contentWindow.postMessage(message, origin);
                return;
            }

            if (data.modalId === modalId && isPoseURL(data.poseURL)) {
                applyPose(group, data.poseURL);
                close();
            }
        }

        window.addEventListener("message", onMessage);
        document.addEventListener("keydown", onKeyDown, true);
        closeButton.addEventListener("click", close);
        overlay.addEventListener("mousedown", (event) => {
            if (event.target === overlay) close();
        });

        timer = setTimeout(() => {
            notice.textContent =
                "The editor did not respond. Check that sd-webui-openpose-editor (with its dist folder) is installed, " +
                "and that " + EDITOR_PATH + " opens in the browser.";
        }, READY_TIMEOUT_MS);

        document.body.append(overlay);
        iframe.src = origin + EDITOR_PATH;
    }

    function ensureButton(group) {
        const els = elementsOf(group);
        if (!els.controlGroup) return;

        let box = els.controlGroup.querySelector(".cnet-edit-pose");
        if (!box) {
            box = document.createElement("div");
            box.className = "cnet-edit-pose";
            const link = document.createElement("a");
            link.title = "Edit the pose in OpenPose Editor";
            link.textContent = "Edit";
            link.addEventListener("click", (event) => {
                event.preventDefault();
                openEditor(group);
            });
            box.append(link);

            const reference = els.downloadBox;
            if (reference && reference.parentNode) reference.parentNode.insertBefore(box, reference);
            else els.controlGroup.append(box);
        }

        box.style.display = currentPoseURL(group) ? "flex" : "none";
    }

    let scheduled = false;
    function scan() {
        scheduled = false;
        for (const group of appRoot().querySelectorAll(".cnet-generated-image-group")) {
            ensureButton(group);
        }
    }

    function scheduleScan() {
        if (scheduled) return;
        scheduled = true;
        requestAnimationFrame(scan);
    }

    if (typeof onUiLoaded === "function") onUiLoaded(scheduleScan);
    if (typeof onUiUpdate === "function") onUiUpdate(scheduleScan);
})();
