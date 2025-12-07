import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore, collection, addDoc, query, where, onSnapshot, deleteDoc, doc, updateDoc, orderBy, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

// Initialize Firebase & Firestore
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// DOM Elements
const taskListEl = document.getElementById('task-list');
const taskInput = document.getElementById('task-input');
const addTaskBtn = document.getElementById('add-task-btn');
const logoutBtn = document.getElementById('logout-btn');
const greetingEl = document.getElementById('greeting');
const emailEl = document.getElementById('user-email');
const avatarEl = document.getElementById('user-avatar');
const loader = document.getElementById('initial-loader');

let currentUser = null;
let unsubscribe = null; // for firestore listener

// Auth State Observer
onAuthStateChanged(auth, (user) => {
    if (!user) {
        window.location.href = 'index.html';
    } else {
        currentUser = user;
        updateUserProfile(user);
        initTasksListener(user.uid);
    }
});

function updateUserProfile(user) {
    const email = user.email;
    const namePart = email.split('@')[0];
    greetingEl.textContent = `Hello, ${namePart.charAt(0).toUpperCase() + namePart.slice(1)}!`;
    emailEl.textContent = email;
    avatarEl.textContent = email.charAt(0).toUpperCase();
}

function initTasksListener(uid) {
    // Query tasks for current user
    // Note: removed orderBy from here to avoid needing a composite index. Sorting is done in JS.
    const q = query(
        collection(db, "tasks"),
        where("uid", "==", uid)
    );

    unsubscribe = onSnapshot(q, (snapshot) => {
        if (loader) loader.classList.add('hidden');

        // Convert to array and sort client-side
        const tasks = [];
        snapshot.forEach(doc => {
            tasks.push({ id: doc.id, ...doc.data() });
        });

        // Sort by createdAt desc
        tasks.sort((a, b) => {
            const timeA = a.createdAt ? a.createdAt.toMillis() : 0;
            const timeB = b.createdAt ? b.createdAt.toMillis() : 0;
            return timeB - timeA;
        });

        renderTasks(tasks);
    }, (error) => {
        console.error("Error reading tasks:", error);
        if (loader) loader.classList.add('hidden');
        if (error.code === 'permission-denied') {
            taskListEl.innerHTML = `<div class="empty-state">
                <p style="color: var(--danger)">Access Denied</p>
                Please set up your Firestore Database rules to <b>"Test Mode"</b> in the Firebase Console.
             </div>`;
        } else if (error.code === 'failed-precondition') {
            alert("Firestore Error: View console for a link to create the required index.");
        }
    });

}

function renderTasks(tasks) {
    taskListEl.innerHTML = '';

    if (tasks.length === 0) {
        taskListEl.innerHTML = `<div class="empty-state">No tasks yet. Add one above!</div>`;
        return;
    }

    tasks.forEach(task => {
        // task is now the data object with an 'id' property injected
        const el = document.createElement('div');
        el.className = `task-item ${task.completed ? 'completed' : ''}`;
        el.innerHTML = `
            <div class="task-content">
                <div class="checkbox-custom ${task.completed ? 'checked' : ''}" data-id="${task.id}"></div>
                <span class="task-text">${escapeHtml(task.text)}</span>
            </div>
            <button class="delete-btn" data-id="${task.id}">Remove</button>
        `;

        // Add Event Listeners avoiding inline handlers
        el.querySelector('.checkbox-custom').addEventListener('click', () => toggleTask(task.id, !task.completed));
        el.querySelector('.delete-btn').addEventListener('click', () => deleteTask(task.id));

        taskListEl.appendChild(el);
    });
}

// Add Task
async function addTask() {
    const text = taskInput.value.trim();
    if (!text || !currentUser) return;

    // Optimistic UI clear
    taskInput.value = '';

    try {
        await addDoc(collection(db, "tasks"), {
            uid: currentUser.uid,
            text: text,
            completed: false,
            createdAt: serverTimestamp()
        });
        showToast("Task added!", "success");
    } catch (e) {
        console.error("Error adding task: ", e);
        showToast("Could not add task. Check console.", "error");
    }
}

// Toggle Task
async function toggleTask(id, newState) {
    try {
        const taskRef = doc(db, "tasks", id);
        await updateDoc(taskRef, {
            completed: newState
        });
    } catch (e) {
        console.error("Error updating task: ", e);
    }
}

// Delete Task
async function deleteTask(id) {
    if (!confirm("Are you sure?")) return;
    try {
        await deleteDoc(doc(db, "tasks", id));
        showToast("Task deleted", "success");
    } catch (e) {
        console.error("Error deleting task: ", e);
    }
}

// Logout
logoutBtn.addEventListener('click', () => {
    if (unsubscribe) unsubscribe();
    signOut(auth).then(() => {
        window.location.href = 'index.html';
    });
});

// Event Listeners for Input
addTaskBtn.addEventListener('click', addTask);
taskInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addTask();
});

function escapeHtml(text) {
    if (!text) return text;
    return text.replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function showToast(message, type = 'success') {
    // Create toast element on the fly
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;

    document.body.appendChild(toast);

    // Trigger animation
    requestAnimationFrame(() => {
        toast.classList.add('show');
    });

    // Remove after 3 seconds
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => {
            document.body.removeChild(toast);
        }, 400); // wait for transition
    }, 3000);
}
