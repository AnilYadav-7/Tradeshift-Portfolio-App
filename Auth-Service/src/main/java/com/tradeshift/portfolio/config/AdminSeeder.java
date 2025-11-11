package com.tradeshift.portfolio.config;

import com.tradeshift.portfolio.domain.Role;
import com.tradeshift.portfolio.domain.UserStatus;
import com.tradeshift.portfolio.model.User;
import com.tradeshift.portfolio.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class AdminSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    private static final String DEFAULT_ADMIN_EMAIL = "padianilanil143@gmail.com";
    private static final String DEFAULT_ADMIN_PASSWORD = "Anil@123";
    private static final String DEFAULT_ADMIN_NAME = "Anil Kumar yadav";
    private static final String DEFAULT_ADMIN_MOBILE = "1234567890";

    @Override
    public void run(String... args) throws Exception {
        // Check if admin already exists
        User existingAdmin = userRepository.findByEmail(DEFAULT_ADMIN_EMAIL);
        if (existingAdmin != null) {
            log.info("✅ Admin user already exists. Skipping seeder.");
            return;
        }

        // Create default admin user
        User admin = new User();
        admin.setFullName(DEFAULT_ADMIN_NAME);
        admin.setEmail(DEFAULT_ADMIN_EMAIL);
        admin.setPassword(passwordEncoder.encode(DEFAULT_ADMIN_PASSWORD));
        admin.setMobile(DEFAULT_ADMIN_MOBILE);
        admin.setRole(Role.ADMIN);
        admin.setStatus(UserStatus.ACTIVE);
        // twoFactorAuth is already initialized as new TwoFactorAuth() with isEnabled=false by default

        userRepository.save(admin);

        log.info("✅ Default admin user created successfully!");
        log.info("📧 Email: {}", DEFAULT_ADMIN_EMAIL);
        log.info("🔑 Password: {}", DEFAULT_ADMIN_PASSWORD);
        log.warn("⚠️  Please change the password after first login!");
    }
}

