package com.tradeshift.portfolio.service;

import com.tradeshift.portfolio.domain.Role;
import com.tradeshift.portfolio.domain.UserStatus;
import com.tradeshift.portfolio.domain.VerificationType;
import com.tradeshift.portfolio.model.TwoFactorAuth;
import com.tradeshift.portfolio.model.User;
import com.tradeshift.portfolio.repository.UserRepository;
import com.tradeshift.portfolio.security.JwtProvider;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

@Service
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;
    private PasswordEncoder passwordEncoder;

    public UserServiceImpl(UserRepository userRepository,PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder=passwordEncoder;
    }

    //find user profile from using jwt token
    @Override
    public User findUserProfileByJwt(String jwt) throws Exception {
        //extract email from token
        String email = JwtProvider.getEmailFromToken(jwt);
        //fetch user details by using findbyemail and return user
        User user = userRepository.findByEmail(email);
        if (user == null) {
            throw new Exception("User not found with email: " + email);
        }
        return user;
    }

    //find user profile by email
    @Override
    public User findUserProfileByEmail(String email) throws Exception {
            User user = userRepository.findByEmail(email);
            if (user == null){
                throw new Exception("User not found with email: " + email);
            }
        return user;
    }

    @Override
    public User findUserProfileByMobile(String mobile) throws Exception {
            User user = userRepository.findByMobile(mobile);
            if (user == null){
                throw new Exception("User not found with mobile: " + mobile);
            }
        return user;
    }

    @Override
    public User enabledTwoFactorAuthentication(VerificationType verificationType,String sendTo,User user) {
        TwoFactorAuth twoFactorAuth=new TwoFactorAuth();
        twoFactorAuth.setEnabled(true);
        twoFactorAuth.setSendTo(verificationType);

        user.setTwoFactorAuth(twoFactorAuth);
        return userRepository.save(user);
    }

    @Override
    public User updatePassword(User user, String newPassword) {
        //if new password is same as old password throw a message cannot be same as old password
        if(passwordEncoder.matches(newPassword, user.getPassword())){
            throw new IllegalArgumentException("New password cannot be same as old password");
        }
        user.setPassword(passwordEncoder.encode(newPassword));
        return userRepository.save(user);
    }

    @Override
    public User saveUser(User user) {
        try {
            // ✅ Find existing user record (just to ensure user exists)
            User existingUser = userRepository.findById(user.getId())
                    .orElseThrow(() -> new RuntimeException("User not found with ID: " + user.getId()));

            // ✅ Update allowed fields
            existingUser.setFullName(user.getFullName());
            existingUser.setEmail(user.getEmail());
            existingUser.setMobile(user.getMobile());
            // ✅ Save and return updated user
            return userRepository.save(existingUser);

        } catch (Exception e) {
            throw new RuntimeException("Failed to update user profile: " + e.getMessage(), e);
        }
    }


    @Override
    public void deleteUser(Long id) {
        userRepository.deleteById(id);
    }

    @Override
    public User updateUserRole(Long id, Role role) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("User not found with ID: " + id));
        user.setRole(role);
        return userRepository.save(user);
    }

    @Override
    public User updateUserStatus(Long id, UserStatus status) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("User not found with ID: " + id));
        user.setStatus(status);
        return userRepository.save(user);
    }

    @Override
    public Page<User> searchUsers(String search, Role role, UserStatus status, Pageable pageable) {
        Specification<User> specification = Specification.allOf();

        if (StringUtils.hasText(search)) {
            String likePattern = "%" + search.trim().toLowerCase() + "%";
            specification = specification.and((root, query, cb) -> cb.or(
                    cb.like(cb.lower(root.get("fullName")), likePattern),
                    cb.like(cb.lower(root.get("email")), likePattern),
                    cb.like(cb.lower(root.get("mobile")), likePattern)
            ));
        }

        if (role != null) {
            specification = specification.and((root, query, cb) -> cb.equal(root.get("role"), role));
        }

        if (status != null) {
            specification = specification.and((root, query, cb) -> cb.equal(root.get("status"), status));
        }

        return userRepository.findAll(specification, pageable);
    }

    @Override
    public User getUserById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("User not found with ID: " + id));
    }
}