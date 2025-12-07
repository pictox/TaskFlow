import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { firebaseConfig } from "./firebase-config.js";

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// DOM Elements
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const loginBtn = document.getElementById('login-btn');
const registerBtn = document.getElementById('register-btn');

// Check Auth State
onAuthStateChanged(auth, (user) => {
    if (user) {
        window.location.href = 'todo.html';
    }
});

// Helper: Toggle Button Loading State
function setBtnLoading(btn, isLoading, text) {
    if (isLoading) {
        btn.innerHTML = `<div class="loader" style="width: 20px; height: 20px; border-width: 2px;"></div>`;
        btn.disabled = true;
    } else {
        btn.innerHTML = `<span>${text}</span>`;
        btn.disabled = false;
    }
}

// Register
if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('register-email').value;
        const password = document.getElementById('register-password').value;

        setBtnLoading(registerBtn, true, 'Create Account');
        try {
            await createUserWithEmailAndPassword(auth, email, password);
            // Redirect handles itself
        } catch (error) {
            alert(error.message);
            setBtnLoading(registerBtn, false, 'Create Account');
        }
    });
}

// Login
if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;

        setBtnLoading(loginBtn, true, 'Sign In');
        try {
            await signInWithEmailAndPassword(auth, email, password);
            // Redirect handles itself
        } catch (error) {
            alert("Login Failed: " + error.message);
            setBtnLoading(loginBtn, false, 'Sign In');
        }
    });
}
