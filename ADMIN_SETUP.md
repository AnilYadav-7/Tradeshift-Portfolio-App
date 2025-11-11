# Admin User Setup Guide

## Admin Credentials Creation

Since the signup form now only creates **USER** role accounts (for security), you need to create an admin user through one of these methods:

### Method 1: Direct Database Insert (Quickest for Development)

Connect to your MySQL database and run this SQL:

```sql
INSERT INTO users (full_name, email, password, mobile, role, status, created_at, updated_at)
VALUES (
    'Admin User',
    'admin@tradeshift.com',
    '$2a$10$YourHashedPasswordHere',  -- Replace with BCrypt hash of your password
    '1234567890',
    'ADMIN',
    'ACTIVE',
    NOW(),
    NOW()
);
```

**To generate BCrypt hash:**
- Use an online BCrypt generator: https://bcrypt-generator.com/
- Or use Java code: `BCrypt.hashpw("yourpassword", BCrypt.gensalt())`
- Or use Spring Boot's PasswordEncoder in a test/main class

### Method 2: Backend Seed Data (Recommended)

Create a database initialization script or use Spring Boot's `data.sql`:

**Create file: `src/main/resources/data.sql`** (if using H2) or add to your MySQL initialization:

```sql
-- Only insert if admin doesn't exist
INSERT INTO users (full_name, email, password, mobile, role, status, created_at, updated_at)
SELECT 'Admin User', 'admin@tradeshift.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '1234567890', 'ADMIN', 'ACTIVE', NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'admin@tradeshift.com');
```

**Note:** Replace `$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy` with your actual BCrypt hash.

### Method 3: Temporary Backend Endpoint (For Initial Setup)

Add a temporary endpoint in your Spring Boot backend for initial admin creation:

```java
@PostMapping("/auth/create-admin")
public ResponseEntity<?> createAdmin(@RequestBody AdminCreateRequest request) {
    // Only allow if no admin exists
    if (userRepository.existsByRole(Role.ADMIN)) {
        return ResponseEntity.badRequest().body("Admin already exists");
    }
    
    User admin = new User();
    admin.setFullName(request.getFullName());
    admin.setEmail(request.getEmail());
    admin.setPassword(passwordEncoder.encode(request.getPassword()));
    admin.setMobile(request.getMobile());
    admin.setRole(Role.ADMIN);
    admin.setStatus(Status.ACTIVE);
    
    userRepository.save(admin);
    return ResponseEntity.ok("Admin created successfully");
}
```

Then call this endpoint once:
```bash
curl -X POST http://localhost:8081/auth/create-admin \
  -H "Content-Type: application/json" \
  -d '{
    "fullName": "Admin User",
    "email": "admin@tradeshift.com",
    "password": "admin123",
    "mobile": "1234567890"
  }'
```

### Method 4: Using Existing Admin (After First Admin is Created)

Once you have at least one admin user:
1. Login as admin at `/login`
2. Go to `/admin/users`
3. Find any USER account
4. Click "Make Admin" button to promote them

## Default Admin Credentials (If Using Seed Data)

If you set up seed data with the example above:
- **Email:** `admin@tradeshift.com`
- **Password:** (whatever you hashed)
- **Role:** ADMIN
- **Status:** ACTIVE

## Testing Admin Access

1. Login with admin credentials at `http://localhost:3000/login`
2. You should be automatically redirected to `/admin/dashboard`
3. You'll see the admin sidebar with:
   - Dashboard
   - Users
   - Portfolios
   - Transactions
   - Profile

## Security Notes

⚠️ **Important:**
- Remove the temporary `/auth/create-admin` endpoint after creating the first admin
- Change the default admin password immediately
- Use strong passwords for admin accounts
- Consider implementing admin approval workflow for production

## Troubleshooting

**Problem:** Can't access admin routes even with ADMIN role
- **Solution:** Check that `user.role === "ADMIN"` in browser console (localStorage)
- Clear browser cache and localStorage, then login again

**Problem:** Admin user exists but can't login
- **Solution:** Check user status is "ACTIVE" in database
- Verify password hash is correct BCrypt format

**Problem:** Signup still shows role dropdown
- **Solution:** Make sure you're using the updated Signup.js (role dropdown removed)

