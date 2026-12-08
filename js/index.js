



const contactsGrid = document.getElementById("contactsGrid");
const addContactBtn = document.getElementById("addContactBtn");
const searchInput = document.getElementById("searchInput");

const modal = document.getElementById("contactModal");
const closeModalBtn = document.getElementById("closeModalBtn");
const cancelModalBtn = document.getElementById("cancelModalBtn");
const contactForm = document.getElementById("contactForm");
const modalTitle = document.getElementById("modalTitle");

const contactId = document.getElementById("contactId");
const contactName = document.getElementById("contactName");
const contactPhone = document.getElementById("contactPhone");
const contactEmail = document.getElementById("contactEmail");
const contactAddress = document.getElementById("contactAddress");
const contactNotes = document.getElementById("contactNotes");
const contactGroup = document.getElementById("contactGroup");
const contactFavorite = document.getElementById("contactFavorite");
const contactEmergency = document.getElementById("contactEmergency");

const avatarInput = document.getElementById("avatarInput");
const avatarPath = document.getElementById("avatarPath");
const avatarPreview = document.getElementById("avatarPreview");

const totalCount = document.getElementById("totalCount");
const favoritesCount = document.getElementById("favoritesCount");
const emergencyCount = document.getElementById("emergencyCount");
const contactsSubtitle = document.getElementById("contactsSubtitle");

const favoritesList = document.getElementById("favoritesList");
const emergencyList = document.getElementById("emergencyList");
const favoritesListMobile = document.getElementById("favoritesListMobile");
const emergencyListMobile = document.getElementById("emergencyListMobile");

// ---------- State ----------

const STORAGE_KEY = "contacts";

let contacts = [];
let editingId = null;
let pendingAvatar = "";

// ---------- Validation patterns ----------

const NAME_PATTERN = /^[a-zA-Z\u0600-\u06FF\s]{2,50}$/;
const PHONE_PATTERN = /^(\+20|0020|20)?0?1[0125][0-9]{8}$/;
const EMAIL_PATTERN = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

// ---------- Storage ----------

function loadContacts() {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        contacts = stored ? JSON.parse(stored) : [];
    } catch (error) {
        contacts = [];
    }

    if (!Array.isArray(contacts)) {
        contacts = [];
    }
}

function saveContacts() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(contacts));
    } catch (error) {
        Swal.fire({
            icon: "warning",
            title: "Storage Full",
            text: "The browser could not save the contact. Try a smaller photo."
        });
    }
}

// ---------- Helpers ----------

function makeId() {
    return "contact_" + Date.now() + "_" + Math.floor(Math.random() * 1000);
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, function (char) {
        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        }[char];


    });
}

// First letter of the first and last word: "Ahmed Ayman" -> "AA"
function getInitials(name) {
    if (!name) return "?";

    const parts = name.trim().split(/\s+/);

    if (parts.length >= 2) {
        return (
            parts[0].charAt(0).toUpperCase() +
            parts[parts.length - 1].charAt(0).toUpperCase()
        );
    }

    return parts[0].charAt(0).toUpperCase();
}

const AVATAR_GRADIENTS = [
    "linear-gradient(to bottom right, #3b82f6, #2563eb)",
    "linear-gradient(to bottom right, #8b5cf6, #9333ea)",
    "linear-gradient(to bottom right, #10b981, #0d9488)",
    "linear-gradient(to bottom right, #f43f5e, #db2777)",
    "linear-gradient(to bottom right, #f59e0b, #ea580c)",
    "linear-gradient(to bottom right, #06b6d4, #2563eb)",
    "linear-gradient(to bottom right, #6366f1, #8b5cf6)",
    "linear-gradient(to bottom right, #d946ef, #db2777)"
];

function getAvatarGradient(name) {
    const index = (name || "").length % AVATAR_GRADIENTS.length;
    return AVATAR_GRADIENTS[index];
}

const GROUP_STYLES = {
    family: "grp-blue",
    friends: "grp-green",
    work: "grp-purple",
    colleagues: "grp-indigo",
    business: "grp-slate",
    school: "grp-amber",
    gym: "grp-orange",
    neighbors: "grp-teal",
    clients: "grp-cyan",
    other: "grp-gray"
};

const GROUP_FALLBACKS = [
    "grp-cyan",
    "grp-rose",
    "grp-lime",
    "grp-fuchsia",
    "grp-sky",
    "grp-violet"
];

function getGroupStyle(group) {
    const key = (group || "").toLowerCase().trim();

    if (GROUP_STYLES[key]) {
        return GROUP_STYLES[key];
    }

    let hash = 0;

    for (let i = 0; i < key.length; i++) {
        hash = key.charCodeAt(i) + ((hash << 5) - hash);
    }

    return GROUP_FALLBACKS[Math.abs(hash) % GROUP_FALLBACKS.length];
}

// ---------- Avatars ----------

function avatarMarkup(contact, size) {
    const sizeClass = size === "large" ? "avatar-lg" : "avatar-sm";

    if (contact.avatar) {
        return `
            <div class="avatar ${sizeClass}">
                <img src="${escapeHTML(contact.avatar)}" alt="${escapeHTML(contact.name)}">
            </div>
        `;
    }

    return `
        <div class="avatar ${sizeClass}" style="background:${getAvatarGradient(contact.name)}">
            ${escapeHTML(getInitials(contact.name))}
        </div>
    `;
}

// ---------- Rendering: contact card ----------

function contactCardMarkup(contact) {
    const favoriteIcon = contact.isFavorite
        ? '<i class="bi bi-star-fill"></i>'
        : '<i class="bi bi-star"></i>';

    const emergencyIcon = contact.isEmergency
        ? '<i class="bi bi-heart-pulse-fill"></i>'
        : '<i class="bi bi-heart"></i>';

    const emergencyBadge = contact.isEmergency
        ? `<span class="badge badge-emerg"><i class="bi bi-heart-pulse-fill"></i>Emergency</span>`
        : "";

    const groupBadge = contact.group
        ? `<span class="badge badge-group ${getGroupStyle(contact.group)}">${escapeHTML(contact.group)}</span>`
        : "";

    const favoriteDot = contact.isFavorite
        ? `<div class="avatar-dot avatar-dot-fav"><i class="bi bi-star-fill"></i></div>`
        : "";

    const emergencyDot = contact.isEmergency
        ? `<div class="avatar-dot avatar-dot-emerg"><i class="bi bi-heart-pulse-fill"></i></div>`
        : "";

    const emailRow = contact.email
        ? `


            <div class="detail-row">
                <div class="detail-icon mini-icon-violet">
                    <i class="bi bi-envelope-fill"></i>
                </div>
                <span class="detail-text">${escapeHTML(contact.email)}</span>
            </div>
        `
        : "";

    const addressRow = contact.address
        ? `
            <div class="detail-row">
                <div class="detail-icon mini-icon-emerald">
                    <i class="bi bi-geo-alt-fill"></i>
                </div>
                <span class="detail-text">${escapeHTML(contact.address)}</span>
            </div>
        `
        : "";

    const badges = groupBadge || emergencyBadge
        ? `<div class="contact-badges">${groupBadge}${emergencyBadge}</div>`
        : "";

    const emailButton = contact.email
        ? `
            <button type="button" class="action-btn action-email" data-action="email" data-id="${contact.id}" title="Email">
                <i class="bi bi-envelope-fill"></i>
            </button>
        `
        : "";

    return `
        <article class="contact-card">
            <div class="contact-body">
                <div class="contact-top">
                    <div class="avatar-wrap">
                        ${avatarMarkup(contact, "large")}
                        ${emergencyDot}
                        ${favoriteDot}
                    </div>
                    <div class="contact-main">
                        <h3 class="contact-name">${escapeHTML(contact.name)}</h3>
                        <div class="phone-row">
                            <div class="mini-icon mini-icon-blue">
                                <i class="bi bi-telephone-fill"></i>
                            </div>
                            <span class="phone-text">${escapeHTML(contact.phone)}</span>
                        </div>
                    </div>
                </div>

                <div class="contact-details">
                    ${emailRow}
                    ${addressRow}
                </div>

                ${badges}
            </div>

            <div class="contact-footer">
                <div class="actions">
                    <a href="tel:${escapeHTML(contact.phone)}" class="action-btn action-call" title="Call">
                        <i class="bi bi-telephone-fill"></i>
                    </a>
                    ${emailButton}
                </div>

                <div class="actions">
                    <button type="button" class="action-btn action-star ${contact.isFavorite ? "active" : ""}"
                        data-action="favorite" data-id="${contact.id}" title="Favorite">
                        ${favoriteIcon}
                    </button>
                    <button type="button" class="action-btn action-heart ${contact.isEmergency ? "active" : ""}"
                        data-action="emergency" data-id="${contact.id}" title="Emergency">
                        ${emergencyIcon}
                    </button>
                    <button type="button" class="action-btn action-edit"
                        data-action="edit" data-id="${contact.id}" title="Edit">
                        <i class="bi bi-pencil-fill"></i>
                    </button>
                    <button type="button" class="action-btn action-delete"


                        data-action="delete" data-id="${contact.id}" title="Delete">
                        <i class="bi bi-trash-fill"></i>
                    </button>
                </div>
            </div>
        </article>
    `;
}

function renderContacts(list) {
    if (!list || list.length === 0) {
        contactsGrid.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">
                    <i class="bi bi-person-rolodex"></i>
                </div>
                <p class="empty-title">No contacts found</p>
                <p class="empty-text">Click "Add Contact" to get started</p>
            </div>
        `;
        return;
    }

    contactsGrid.innerHTML = list.map(contactCardMarkup).join("");
}



function sidebarItemMarkup(contact, type, compact) {
    const avatar = avatarMarkup(contact, "small");
    const phone = escapeHTML(contact.phone);

    if (compact) {
        return `
            <a href="tel:${phone}" class="side-item side-item-${type}">
                ${avatar}
                <div class="side-info">
                    <h4 class="side-name">${escapeHTML(contact.name)}</h4>
                    <p class="side-phone">${phone}</p>
                </div>
            </a>
        `;
    }

    return `
        <div class="side-item side-item-${type}">
            ${avatar}
            <div class="side-info">
                <h4 class="side-name">${escapeHTML(contact.name)}</h4>
                <p class="side-phone">${phone}</p>
            </div>
            <a href="tel:${phone}" class="side-call side-call-${type}" title="Call">
                <i class="bi bi-telephone-fill"></i>
            </a>
        </div>
    `;
}

function renderSidebar(desktopElement, mobileElement, list, type, emptyText) {
    const empty = `<div class="panel-empty">${emptyText}</div>`;

    if (desktopElement) {
        desktopElement.innerHTML = list.length === 0
            ? empty
            : list.map(contact => sidebarItemMarkup(contact, type, false)).join("");
    }

    if (mobileElement) {
        mobileElement.innerHTML = list.length === 0
            ? empty
            : list.map(contact => sidebarItemMarkup(contact, type, true)).join("");
    }
}


function renderStats() {
    const favorites = contacts.filter(contact => contact.isFavorite);
    const emergency = contacts.filter(contact => contact.isEmergency);

    totalCount.textContent = contacts.length;
    favoritesCount.textContent = favorites.length;
    emergencyCount.textContent = emergency.length;
    contactsSubtitle.textContent = "Manage and organize your " + contacts.length + " contacts";
}



function renderAll(list) {
    const visible = list || contacts;

    renderStats();
    renderContacts(visible);

    renderSidebar(
        favoritesList,
        favoritesListMobile,
        contacts.filter(contact => contact.isFavorite),
        "fav",
        "No favorites yet"
    );

    renderSidebar(
        emergencyList,
        emergencyListMobile,
        contacts.filter(contact => contact.isEmergency),
        "emerg",
        "No emergency contacts"
    );
}



function filterContacts() {
    const value = searchInput.value.trim().toLowerCase();


    if (!value) {
        renderAll(contacts);
        return;
    }

    const filtered = contacts.filter(contact => {
        return (
            contact.name.toLowerCase().includes(value) ||
            contact.phone.includes(value) ||
            (contact.email || "").toLowerCase().includes(value)
        );
    });

    renderAll(filtered);
}



function setAvatarPreview(src, name) {
    if (src) {
        avatarPreview.innerHTML = `<img src="${escapeHTML(src)}" alt="Avatar">`;
        return;
    }

    if (name) {
        avatarPreview.textContent = getInitials(name);
        return;
    }

    avatarPreview.innerHTML = '<i class="bi bi-person"></i>';
}

function openModal() {
    modal.classList.add("is-open");
    document.body.style.overflow = "hidden";
}

function closeModal() {
    modal.classList.remove("is-open");
    document.body.style.overflow = "";

    contactForm.reset();
    editingId = null;
    pendingAvatar = "";
    avatarPath.value = "";
    setAvatarPreview("");
    clearFieldError(contactName, "contactNameError");
    clearFieldError(contactPhone, "contactPhoneError");
    clearFieldError(contactEmail, "contactEmailError");
}

function openAddModal() {
    closeModal();
    modalTitle.textContent = "Add New Contact";
    contactId.value = "";
    openModal();
}

function openEditModal(id) {
    const contact = contacts.find(item => item.id === id);

    if (!contact) return;

    editingId = id;
    pendingAvatar = contact.avatar || "";

    modalTitle.textContent = "Edit Contact";
    contactId.value = contact.id;
    contactName.value = contact.name;
    contactPhone.value = contact.phone;
    contactEmail.value = contact.email || "";
    contactAddress.value = contact.address || "";
    contactNotes.value = contact.notes || "";
    contactGroup.value = contact.group || "";
    contactFavorite.checked = !!contact.isFavorite;
    contactEmergency.checked = !!contact.isEmergency;
    avatarPath.value = contact.avatar || "";

    setAvatarPreview(contact.avatar, contact.name);
    openModal();
}



function showFieldError(input, errorId) {
    input.classList.add("is-invalid");
    document.getElementById(errorId).classList.add("is-visible");
}

function clearFieldError(input, errorId) {
    input.classList.remove("is-invalid");
    document.getElementById(errorId).classList.remove("is-visible");
}

function validateNameField() {
    const value = contactName.value.trim();

    if (value.length === 0 || NAME_PATTERN.test(value)) {
        clearFieldError(contactName, "contactNameError");
    } else {
        showFieldError(contactName, "contactNameError");
    }
}

function validatePhoneField() {
    const value = contactPhone.value.trim();

    if (value.length === 0 || PHONE_PATTERN.test(value)) {
        clearFieldError(contactPhone, "contactPhoneError");
    } else {
        showFieldError(contactPhone, "contactPhoneError");
    }
}

function validateEmailField() {
    const value = contactEmail.value.trim();

    if (value.length === 0 || EMAIL_PATTERN.test(value)) {
        clearFieldError(contactEmail, "contactEmailError");
    } else {
        showFieldError(contactEmail, "contactEmailError");
    }
}



function handleAvatarChange(event) {
    const file = event.target.files[0];


    if (!file) return;

    const reader = new FileReader();

    reader.onload = function (loadEvent) {
        // Shrink the photo before saving it, so localStorage stays small
        const image = new Image();

        image.onload = function () {
            const size = 240;
            const canvas = document.createElement("canvas");
            canvas.width = size;
            canvas.height = size;

            const context = canvas.getContext("2d");
            const side = Math.min(image.width, image.height);
            const startX = (image.width - side) / 2;
            const startY = (image.height - side) / 2;

            context.drawImage(image, startX, startY, side, side, 0, 0, size, size);

            pendingAvatar = canvas.toDataURL("image/jpeg", 0.8);
            avatarPath.value = pendingAvatar;
            setAvatarPreview(pendingAvatar);
        };

        image.src = loadEvent.target.result;
    };

    reader.readAsDataURL(file);
}



function handleSubmit(event) {
    event.preventDefault();

    const name = contactName.value.trim();
    const phone = contactPhone.value.trim();
    const email = contactEmail.value.trim();
    const address = contactAddress.value.trim();
    const notes = contactNotes.value.trim();
    const group = contactGroup.value;

    if (!name) {
        Swal.fire({
            icon: "error",
            title: "Missing Name",
            text: "Please enter a name for the contact!"
        });
        contactName.focus();
        return;
    }

    if (!NAME_PATTERN.test(name)) {
        Swal.fire({
            icon: "error",
            title: "Invalid Name",
            text: "Name should contain only letters and spaces (2-50 characters)"
        });
        contactName.focus();
        return;
    }

    if (!phone) {
        Swal.fire({
            icon: "error",
            title: "Missing Phone",
            text: "Please enter a phone number!"
        });
        contactPhone.focus();
        return;
    }

    if (!PHONE_PATTERN.test(phone)) {
        Swal.fire({
            icon: "error",
            title: "Invalid Phone",
            text: "Please enter a valid Egyptian phone number (e.g., 01012345678 or +201012345678)"
        });
        contactPhone.focus();
        return;
    }

    const duplicate = contacts.find(contact => {
        const storedPhone = contact.phone.replace(/[\s\-() +]/g, "");
        const newPhone = phone.replace(/[\s\-() +]/g, "");

        if (editingId && contact.id === editingId) {
            return false;
        }

        return storedPhone === newPhone;
    });

    if (duplicate) {
        Swal.fire({
            icon: "error",
            title: "Duplicate Phone Number",
            text: "A contact with this phone number already exists: " + duplicate.name
        });
        contactPhone.focus();
        return;
    }

    if (email && !EMAIL_PATTERN.test(email)) {
        Swal.fire({
            icon: "error",
            title: "Invalid Email",
            text: "Please enter a valid email address"
        });
        contactEmail.focus();
        return;
    }

    const data = {
        name: name,
        phone: phone,
        email: email,
        address: address,
        notes: notes,
        group: group,
        avatar: pendingAvatar,
        isFavorite: contactFavorite.checked,


        isEmergency: contactEmergency.checked
    };

    if (editingId) {
        const index = contacts.findIndex(contact => contact.id === editingId);

        if (index !== -1) {
            contacts[index] = Object.assign({}, contacts[index], data);
        }

        saveContacts();
        closeModal();
        renderAll(contacts);

        Swal.fire({
            icon: "success",
            title: "Updated!",
            text: "Contact has been updated successfully.",
            timer: 1500,
            showConfirmButton: false
        });

        return;
    }

    contacts.push(Object.assign({
        id: makeId(),
        createdAt: new Date().toISOString()
    }, data));

    saveContacts();
    closeModal();
    searchInput.value = "";
    renderAll(contacts);

    Swal.fire({
        icon: "success",
        title: "Added!",
        text: "Contact has been added successfully.",
        timer: 1500,
        showConfirmButton: false
    });
}



function toggleFavorite(id) {
    const contact = contacts.find(item => item.id === id);

    if (!contact) return;

    contact.isFavorite = !contact.isFavorite;
    saveContacts();
    filterContacts();
}

function toggleEmergency(id) {
    const contact = contacts.find(item => item.id === id);

    if (!contact) return;

    contact.isEmergency = !contact.isEmergency;
    saveContacts();
    filterContacts();
}

function deleteContact(id) {
    const contact = contacts.find(item => item.id === id);

    if (!contact) return;

    Swal.fire({
        title: "Delete Contact?",
        text: "Are you sure you want to delete " + contact.name + "? This action cannot be undone.",
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#dc2626",
        cancelButtonColor: "#6b7280",
        confirmButtonText: "Yes, delete it!",
        cancelButtonText: "Cancel"
    }).then(function (result) {
        if (!result.isConfirmed) return;

        contacts = contacts.filter(item => item.id !== id);
        saveContacts();
        filterContacts();

        Swal.fire({
            icon: "success",
            title: "Deleted!",
            text: "Contact has been deleted.",
            timer: 1500,
            showConfirmButton: false
        });
    });
}

function emailContact(id) {
    const contact = contacts.find(item => item.id === id);

    if (!contact || !contact.email) {
        Swal.fire({
            icon: "warning",
            title: "No Email",
            text: "This contact does not have an email address."
        });
        return;
    }

    window.location.href = "mailto:" + contact.email;
}



function bindEvents() {
    addContactBtn.addEventListener("click", openAddModal);
    closeModalBtn.addEventListener("click", closeModal);
    cancelModalBtn.addEventListener("click", closeModal);
    contactForm.addEventListener("submit", handleSubmit);
    avatarInput.addEventListener("change", handleAvatarChange);
    searchInput.addEventListener("input", filterContacts);

    contactName.addEventListener("input", validateNameField);
    contactPhone.addEventListener("input", validatePhoneField);
    contactEmail.addEventListener("input", validateEmailField);

    modal.addEventListener("click", function (event) {


        if (event.target === modal || event.target.id === "modalBackdrop") {
            closeModal();
        }
    });

    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && modal.classList.contains("is-open")) {
            closeModal();
        }
    });

    contactsGrid.addEventListener("click", function (event) {
        const button = event.target.closest("button[data-action]");

        if (!button) return;

        const action = button.dataset.action;
        const id = button.dataset.id;

        if (action === "favorite") toggleFavorite(id);
        if (action === "emergency") toggleEmergency(id);
        if (action === "edit") openEditModal(id);
        if (action === "delete") deleteContact(id);
        if (action === "email") emailContact(id);
    });
}



function init() {
    loadContacts();
    bindEvents();
    renderAll(contacts);
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
} else {
    init();
}