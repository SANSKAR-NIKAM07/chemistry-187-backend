// ─────────────────────────────────────────────────────────────
// FRONTEND INTEGRATION FILE
// Paste the relevant sections into your index.html <script> tag
// ─────────────────────────────────────────────────────────────

// ══════════════════════════════════════════════════════════════
// STEP 1 — Add these CDN scripts in your HTML <head>
// ══════════════════════════════════════════════════════════════
/*
<script src="https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/10.7.1/firebase-auth-compat.js"></script>
<script src="https://checkout.razorpay.com/v1/checkout.js"></script>
*/

// ══════════════════════════════════════════════════════════════
// STEP 2 — Firebase config (get from Firebase Console →
//          Project Settings → Your Apps → Add Web App)
// ══════════════════════════════════════════════════════════════
const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "chemistry-187.firebaseapp.com",
    projectId: "chemistry-187",
    storageBucket: "chemistry-187.appspot.com",
    messagingSenderId: "YOUR_SENDER_ID",
    appId: "YOUR_APP_ID",
};
firebase.initializeApp(firebaseConfig);
const fbAuth = firebase.auth();

// ══════════════════════════════════════════════════════════════
// STEP 3 — API base URL (change after deploying backend)
// ══════════════════════════════════════════════════════════════
const API = 'http://localhost:4000/api'; // change to your Railway/Render URL after deploy

// ══════════════════════════════════════════════════════════════
// HELPER — Get auth token and call your backend
// ══════════════════════════════════════════════════════════════
async function apiCall(method, path, body = null) {
    const user = fbAuth.currentUser;
    const token = user ? await user.getIdToken() : null;

    const res = await fetch(API + path, {
        method,
        headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body ? JSON.stringify(body) : null,
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'API error');
    return data;
}

// ══════════════════════════════════════════════════════════════
// AUTH — Replace your existing login/signup buttons with these
// ══════════════════════════════════════════════════════════════

// SIGN UP
async function handleSignup() {
    const name = document.getElementById('signupName').value.trim();
    const email = document.getElementById('signupEmail').value.trim();
    const phone = document.getElementById('signupPhone').value.trim();
    const pass = document.getElementById('signupPass').value;

    try {
        // 1. Create user in Firebase Auth
        const cred = await fbAuth.createUserWithEmailAndPassword(email, pass);

        // 2. Register user profile in your backend (creates Firestore doc)
        await apiCall('POST', '/auth/register', { name, phone });

        toast('🎉 Account created! Welcome to Chemistry 18/7');
        goPage('dash');
        renderAll();
    } catch (err) {
        toast('❌ ' + err.message);
    }
}

// LOGIN
async function handleLogin() {
    const email = document.getElementById('loginEmail').value.trim();
    const pass = document.getElementById('loginPass').value;

    try {
        await fbAuth.signInWithEmailAndPassword(email, pass);
        const user = await apiCall('GET', '/auth/me');

        // Update UI based on role
        if (user.role === 'admin') {
            goPage('admin');
        } else {
            currentUserRole = user.role; // 'free' or 'premium'
            goPage('dash');
            renderAll();
        }
        toast('👋 Welcome back, ' + (user.name || email.split('@')[0]) + '!');
    } catch (err) {
        toast('❌ ' + err.message);
    }
}

// LOGOUT
async function handleLogout() {
    await fbAuth.signOut();
    goPage('landing');
    toast('👋 Logged out');
}

// Auto-login on page load (if already logged in)
fbAuth.onAuthStateChanged(async(user) => {
    if (user) {
        try {
            const profile = await apiCall('GET', '/auth/me');
            currentUserRole = profile.role;
            // Optionally auto-redirect to dashboard if not on landing
        } catch (e) {
            console.log('Could not fetch profile:', e.message);
        }
    }
});

// ══════════════════════════════════════════════════════════════
// PAYMENT — Replace openModal() with this full Razorpay flow
// ══════════════════════════════════════════════════════════════
async function startPayment() {
    try {
        toast('⏳ Creating payment order…');

        // 1. Create order on backend
        const order = await apiCall('POST', '/payment/create-order');

        // 2. Open Razorpay popup
        const options = {
            key: order.keyId,
            amount: order.amount,
            currency: order.currency,
            name: 'Chemistry 18/7',
            description: 'Premium Batch Access',
            order_id: order.orderId,
            handler: async function(response) {
                // 3. Verify payment on backend
                try {
                    await apiCall('POST', '/payment/verify', {
                        razorpay_order_id: response.razorpay_order_id,
                        razorpay_payment_id: response.razorpay_payment_id,
                        razorpay_signature: response.razorpay_signature,
                    });
                    currentUserRole = 'premium';
                    toast('✅ Premium access unlocked! Enjoy all content.');
                    renderAll(); // Refresh UI to show premium content
                } catch (err) {
                    toast('❌ Payment verification failed: ' + err.message);
                }
            },
            prefill: {
                email: fbAuth.currentUser ? .email || '',
            },
            theme: { color: '#00f0a0' },
        };

        const rzp = new Razorpay(options);
        rzp.on('payment.failed', function(resp) {
            toast('❌ Payment failed: ' + resp.error.description);
        });
        rzp.open();
    } catch (err) {
        toast('❌ Could not start payment: ' + err.message);
    }
}

// ══════════════════════════════════════════════════════════════
// CONTENT — Load real content from backend
// ══════════════════════════════════════════════════════════════
async function loadContent() {
    try {
        const items = await apiCall('GET', '/content/list');
        renderContentGrid(items); // pass real data to your renderContent function
    } catch (err) {
        console.error('Could not load content:', err.message);
    }
}

// Open a premium PDF or video (gets a 15-minute signed URL)
async function openContent(contentId, type) {
    try {
        toast('⏳ Loading content…');
        const { url } = await apiCall('GET', `/content/${contentId}/url`);

        if (type === 'pdf') {
            // Open PDF in your protected viewer
            document.getElementById('pdfFrame').src = url;
            switchSub('pdf');
        } else {
            // Set video source
            document.getElementById('videoSource').src = url;
            switchSub('video');
        }
    } catch (err) {
        if (err.message.includes('UPGRADE_REQUIRED')) {
            openModal(); // Show payment modal
        } else {
            toast('❌ ' + err.message);
        }
    }
}

// ══════════════════════════════════════════════════════════════
// DOUBTS — Load real doubts from backend
// ══════════════════════════════════════════════════════════════
async function loadDoubts() {
    try {
        const doubts = await apiCall('GET', '/community/doubts');
        renderDoubtsFromData(doubts);
    } catch (err) {
        console.error('Could not load doubts:', err);
    }
}

async function submitDoubt() {
    const title = document.getElementById('doubtTitle').value.trim();
    const body = document.getElementById('doubtBody').value.trim();
    const topic = document.getElementById('doubtTopic').value;
    if (!title || !body) { toast('⚠️ Fill in title and description'); return; }

    try {
        await apiCall('POST', '/community/doubts', { title, body, topic });
        document.getElementById('doubtTitle').value = '';
        document.getElementById('doubtBody').value = '';
        await loadDoubts();
        toast('✅ Doubt posted!');
    } catch (err) {
        toast('❌ ' + err.message);
    }
}

// ══════════════════════════════════════════════════════════════
// PROGRESS — Save progress to backend
// ══════════════════════════════════════════════════════════════
async function saveProgress(chapter, percentage) {
    try {
        await apiCall('POST', '/progress/update', { chapter, percentage });
    } catch (err) {
        console.error('Progress save failed:', err.message);
    }
}