# 🛡️ Admin Portal: Extreme Security Protocol

To protect the Fortune SS management platform, we have implemented a high-security access protocol. Access is strictly controlled through a **Double-Lock (Two-Factor)** system.

---

## 🔐 The Login Protocol
Accessing the dashboard now requires two distinct verification steps every time:

1.  **Step 1: Credentials Check**
    - Enter your registered **Email** and **Password**.
    - If you are not on the authorized `admins` list, you will be rejected immediately.

2.  **Step 2: One-Time Access Link**
    - Even with a correct password, you are **not** allowed in yet.
    - The system will send a **One-Time Access Link** to your inbox.
    - Close the portal and check your email. Click the link to finally reveal the dashboard.

> [!IMPORTANT]
> **Strict Session Policy**: For maximum security, sessions **do not persist**. 
> - If you **refresh the page**, you will be logged out.
> - If you close your browser tab, you will be logged out.
> - You must complete the Double-Lock (Password + Link) every time you want to enter.

---

## 🎯 How to Manage Authorized Admins
Access is controlled through the **Firestore Database**. No one can enter unless their email is in the registry.

### 1. Adding a New Admin
1.  Go to the **Firebase Console** -> **Firestore Database**.
2.  Open the `admins` collection.
3.  Create a **New Document**:
    - **Document ID**: Use the admin's exact email address (e.g., `teacher@gmail.com`).
    - **Field**: `role` (string) = `admin`.
4.  Tell the admin to visit the login page!

### 2. Revoking Access
- Simply **Delete** the document with the user's email from the `admins` collection. They will be kicked out of the portal instantly.

---

## 🚨 Troubleshooting
- **Link not arriving?** Check your **Spam/Junk** folder.
- **Access Restricted?** Ensure your email is added to the `admins` collection in Firestore.
- **Session Expiring?** Remember: This portal does not save logins. Any refresh or closure triggers a logout for your protection.
