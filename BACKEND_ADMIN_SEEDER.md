# Backend Admin Seeder Implementation Guide

## Spring Boot Admin Seeder Class

Backend lo admin user automatically create చేయడానికి, ఈ seeder class add చేయండి:

### Option 1: CommandLineRunner Seeder (Recommended)

**File:** `src/main/java/com/tradeshift/auth/config/AdminSeeder.java`

```java
package com.tradeshift.auth.config;

import com.tradeshift.auth.entity.User;
import com.tradeshift.auth.entity.Role;
import com.tradeshift.auth.entity.Status;
import com.tradeshift.auth.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;

@Component
public class AdminSeeder implements CommandLineRunner {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) throws Exception {
        // Check if admin already exists
        if (userRepository.existsByEmail("admin@tradeshift.com")) {
            System.out.println("✅ Admin user already exists. Skipping seeder.");
            return;
        }

        // Create default admin user
        User admin = new User();
        admin.setFullName("System Administrator");
        admin.setEmail("admin@tradeshift.com");
        admin.setPassword(passwordEncoder.encode("Admin@123")); // Change this password!
        admin.setMobile("1234567890");
        admin.setRole(Role.ADMIN);
        admin.setStatus(Status.ACTIVE);
        admin.setTwoFactorEnabled(false);
        admin.setCreatedAt(LocalDateTime.now());
        admin.setUpdatedAt(LocalDateTime.now());

        userRepository.save(admin);
        System.out.println("✅ Default admin user created successfully!");
        System.out.println("📧 Email: admin@tradeshift.com");
        System.out.println("🔑 Password: Admin@123");
        System.out.println("⚠️  Please change the password after first login!");
    }
}
```

### Option 2: ApplicationListener Seeder (Alternative)

**File:** `src/main/java/com/tradeshift/auth/config/AdminSeeder.java`

```java
package com.tradeshift.auth.config;

import com.tradeshift.auth.entity.User;
import com.tradeshift.auth.entity.Role;
import com.tradeshift.auth.entity.Status;
import com.tradeshift.auth.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.ApplicationListener;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;

@Component
public class AdminSeeder implements ApplicationListener<ApplicationReadyEvent> {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Override
    public void onApplicationEvent(ApplicationReadyEvent event) {
        // Check if admin already exists
        if (userRepository.existsByEmail("admin@tradeshift.com")) {
            System.out.println("✅ Admin user already exists. Skipping seeder.");
            return;
        }

        // Create default admin user
        User admin = new User();
        admin.setFullName("System Administrator");
        admin.setEmail("admin@tradeshift.com");
        admin.setPassword(passwordEncoder.encode("Admin@123")); // Change this password!
        admin.setMobile("1234567890");
        admin.setRole(Role.ADMIN);
        admin.setStatus(Status.ACTIVE);
        admin.setTwoFactorEnabled(false);
        admin.setCreatedAt(LocalDateTime.now());
        admin.setUpdatedAt(LocalDateTime.now());

        userRepository.save(admin);
        System.out.println("✅ Default admin user created successfully!");
        System.out.println("📧 Email: admin@tradeshift.com");
        System.out.println("🔑 Password: Admin@123");
        System.out.println("⚠️  Please change the password after first login!");
    }
}
```

### Option 3: Using @PostConstruct (Simple)

**File:** `src/main/java/com/tradeshift/auth/config/AdminSeeder.java`

```java
package com.tradeshift.auth.config;

import com.tradeshift.auth.entity.User;
import com.tradeshift.auth.entity.Role;
import com.tradeshift.auth.entity.Status;
import com.tradeshift.auth.repository.UserRepository;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;

@Component
public class AdminSeeder {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @PostConstruct
    public void init() {
        // Check if admin already exists
        if (userRepository.existsByEmail("admin@tradeshift.com")) {
            System.out.println("✅ Admin user already exists. Skipping seeder.");
            return;
        }

        // Create default admin user
        User admin = new User();
        admin.setFullName("System Administrator");
        admin.setEmail("admin@tradeshift.com");
        admin.setPassword(passwordEncoder.encode("Admin@123")); // Change this password!
        admin.setMobile("1234567890");
        admin.setRole(Role.ADMIN);
        admin.setStatus(Status.ACTIVE);
        admin.setTwoFactorEnabled(false);
        admin.setCreatedAt(LocalDateTime.now());
        admin.setUpdatedAt(LocalDateTime.now());

        userRepository.save(admin);
        System.out.println("✅ Default admin user created successfully!");
        System.out.println("📧 Email: admin@tradeshift.com");
        System.out.println("🔑 Password: Admin@123");
        System.out.println("⚠️  Please change the password after first login!");
    }
}
```

### Option 4: Using data.sql (For H2/MySQL)

**File:** `src/main/resources/data.sql`

```sql
-- Insert admin user only if it doesn't exist
INSERT INTO users (full_name, email, password, mobile, role, status, two_factor_enabled, created_at, updated_at)
SELECT 
    'System Administrator',
    'admin@tradeshift.com',
    '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', -- BCrypt hash of "Admin@123"
    '1234567890',
    'ADMIN',
    'ACTIVE',
    false,
    NOW(),
    NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM users WHERE email = 'admin@tradeshift.com'
);
```

**Note:** Replace the BCrypt hash with your own. Generate it using:
```java
BCrypt.hashpw("Admin@123", BCrypt.gensalt())
```

## Configuration

### application.properties / application.yml

Make sure these properties are set:

```properties
# For data.sql to work
spring.sql.init.mode=always
spring.sql.init.data-locations=classpath:data.sql
```

Or in `application.yml`:
```yaml
spring:
  sql:
    init:
      mode: always
      data-locations: classpath:data.sql
```

## Security Best Practices

1. **Change Default Password**: First login తర్వాత password change చేయండి
2. **Environment Variables**: Production lo password environment variable lo store చేయండి:

```java
@Value("${admin.default.password:Admin@123}")
private String defaultAdminPassword;
```

3. **Disable in Production**: Production lo seeder disable చేయండి:

```java
@Profile("!prod") // Only run in non-production environments
@Component
public class AdminSeeder implements CommandLineRunner {
    // ...
}
```

## Testing

1. Backend start చేయండి
2. Console lo ఈ message రావాలి:
   ```
   ✅ Default admin user created successfully!
   📧 Email: admin@tradeshift.com
   🔑 Password: Admin@123
   ```
3. Frontend lo login చేయండి:
   - Email: `admin@tradeshift.com`
   - Password: `Admin@123`
4. Automatically `/admin/dashboard` redirect అవుతుంది

## Troubleshooting

**Problem:** Seeder run కావడం లేదు
- **Solution:** `@Component` annotation check చేయండి
- Spring Boot component scan lo package include అయిందా verify చేయండి

**Problem:** "Admin already exists" message రావడం లేదు
- **Solution:** Database lo admin user already exists అయి ఉండవచ్చు
- Database check చేయండి: `SELECT * FROM users WHERE role = 'ADMIN';`

**Problem:** PasswordEncoder bean not found
- **Solution:** SecurityConfig lo PasswordEncoder bean define చేయండి:
```java
@Bean
public PasswordEncoder passwordEncoder() {
    return new BCryptPasswordEncoder();
}
```

## Recommended Approach

**Development:** Option 1 (CommandLineRunner) - Simple and reliable
**Production:** Option 4 (data.sql) with environment variables for password


