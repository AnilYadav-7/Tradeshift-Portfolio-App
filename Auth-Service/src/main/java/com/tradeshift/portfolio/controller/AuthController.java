package com.tradeshift.portfolio.controller;

import com.tradeshift.portfolio.domain.Role;
import com.tradeshift.portfolio.domain.UserStatus;
import com.tradeshift.portfolio.domain.VerificationType;
import com.tradeshift.portfolio.model.TwoFactorOTP;
import com.tradeshift.portfolio.model.User;
import com.tradeshift.portfolio.otp.OtpUtils;
import com.tradeshift.portfolio.repository.UserRepository;
import com.tradeshift.portfolio.response.AuthResponse;
import com.tradeshift.portfolio.security.JwtProvider;
import com.tradeshift.portfolio.service.CustomUserDetailsService;
import com.tradeshift.portfolio.service.EmailService;
import com.tradeshift.portfolio.service.SmsService;
import com.tradeshift.portfolio.service.TwoFactorOTPService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private final UserRepository userRepository;
    private CustomUserDetailsService customUserDetailsService;
    private final PasswordEncoder passwordEncoder;
    private TwoFactorOTPService twoFactorOTPService;
    private EmailService emailService;
    private SmsService smsService;

    // inject both through constructor
    public AuthController(UserRepository userRepository, SmsService smsService, EmailService emailService, TwoFactorOTPService twoFactorOTPService, PasswordEncoder passwordEncoder, CustomUserDetailsService customUserDetailsService) {
        this.userRepository = userRepository;
        this.twoFactorOTPService = twoFactorOTPService;
        this.emailService = emailService;
        this.smsService = smsService;
        this.passwordEncoder = passwordEncoder;
        this.customUserDetailsService = customUserDetailsService;
    }

    @PostMapping("/signup")
    public ResponseEntity<AuthResponse> register(@RequestBody User user) throws Exception {

        // Check if email already exists
        User isEmailExist = userRepository.findByEmail(user.getEmail());
        if (isEmailExist != null) {
            throw new Exception("Email already in use with another account");
        }

        // Create new user
        User newUser = new User();
        newUser.setFullName(user.getFullName());
        newUser.setEmail(user.getEmail());
        newUser.setPassword(passwordEncoder.encode(user.getPassword()));
        newUser.setMobile(user.getMobile());
        newUser.setRole(Role.USER);

        userRepository.save(newUser);

        // Auto-login after successful registration with authorities
        UserDetails userDetails = customUserDetailsService.loadUserByUsername(newUser.getEmail());

        Authentication authentication = new UsernamePasswordAuthenticationToken(
                userDetails,
                null,
                userDetails.getAuthorities()
        );

        SecurityContextHolder.getContext().setAuthentication(authentication);

        // Generate JWT with authorities
        String jwtToken = JwtProvider.generateToken(authentication);

        // Return success response with JWT
        AuthResponse authResponse = new AuthResponse();
        authResponse.setJwt(jwtToken);
        authResponse.setSuccess(true);
        authResponse.setMessage("User registered successfully");
        return new ResponseEntity<>(authResponse, HttpStatus.CREATED);
    }

    @PostMapping("/signin")
    public ResponseEntity<AuthResponse> login(@RequestBody User user) throws Exception {
        String userName = user.getEmail();
        String password = user.getPassword();

        // Authenticate
        Authentication authentication = authenticate(userName, password);
        SecurityContextHolder.getContext().setAuthentication(authentication);
        User authUser = userRepository.findByEmail(userName);

        if (authUser.getStatus() == UserStatus.INACTIVE) {
            throw new BadCredentialsException("Account is inactive. Please contact support.");
        }

        // If 2FA enabled
        if (authUser.getTwoFactorAuth() != null && authUser.getTwoFactorAuth().isEnabled()) {
            AuthResponse res = new AuthResponse();
            res.setMessage("2FA required. OTP sent to your email.");
            res.setRequires2FA(true);
            res.setSuccess(true);

            // Generate OTP
            String otp = OtpUtils.generateOtp();

            // Delete old OTP if exists
            TwoFactorOTP oldOtp = twoFactorOTPService.findByUser(authUser.getId());
            if (oldOtp != null) twoFactorOTPService.deleteOTP(oldOtp);

            // Create new OTP linked with JWT
            String jwtToken = JwtProvider.generateToken(authentication);
            TwoFactorOTP newOtp = twoFactorOTPService.createOTP(authUser, otp, jwtToken);

            // Send OTP
            if (authUser.getTwoFactorAuth().getSendTo().equals(VerificationType.EMAIL)) {
                emailService.sendVerificationOtpEmail(authUser.getEmail(), otp);
            } else {
                smsService.sendOtpSms(authUser.getMobile(), otp);
            }

            res.setSession(newOtp.getId());
            return new ResponseEntity<>(res, HttpStatus.ACCEPTED);
        }

        // Normal login
        String jwtToken = JwtProvider.generateToken(authentication);
        AuthResponse response = new AuthResponse();
        response.setJwt(jwtToken);
        response.setSuccess(true);
        response.setRequires2FA(false);
        response.setMessage("Login successful");
        return new ResponseEntity<>(response, HttpStatus.OK);
    }
    private Authentication authenticate(String userName, String password) {
        UserDetails userDetails = customUserDetailsService.loadUserByUsername(userName);
        if (userDetails == null) {
            throw new BadCredentialsException("Invalid username");
        }
        if (!passwordEncoder.matches(password, userDetails.getPassword())) {
            throw new BadCredentialsException("Invalid password");
        }
        return new UsernamePasswordAuthenticationToken(userDetails, password, userDetails.getAuthorities());
    }
    @PostMapping("/verify-signin-otp/{otp}")
    public ResponseEntity<AuthResponse> verifySigninOtp(
            @PathVariable String otp,
            @RequestParam String id) throws Exception {

        TwoFactorOTP twoFactorOTP = twoFactorOTPService.findById(id);
        if (twoFactorOTP == null)
            throw new BadCredentialsException("Invalid session or expired OTP");

        if (twoFactorOTPService.verifyOTP(twoFactorOTP, otp)) {
            AuthResponse res = new AuthResponse();
            res.setMessage("OTP verified successfully");
            res.setJwt(twoFactorOTP.getJwt());
            res.setSuccess(true);
            res.setRequires2FA(false);

            twoFactorOTPService.deleteOTP(twoFactorOTP);
            return new ResponseEntity<>(res, HttpStatus.OK);
        }

        throw new BadCredentialsException("Invalid or expired OTP");
    }
}