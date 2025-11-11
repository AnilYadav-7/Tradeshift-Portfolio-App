package com.tradeshift.portfolio.service;
import com.tradeshift.portfolio.domain.Role;
import com.tradeshift.portfolio.domain.UserStatus;
import com.tradeshift.portfolio.domain.VerificationType;
import com.tradeshift.portfolio.model.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface UserService {

    public User findUserProfileByJwt(String jwt) throws Exception;
    public User findUserProfileByEmail(String email) throws Exception;
    public User findUserProfileByMobile(String mobile) throws Exception;
    public User enabledTwoFactorAuthentication(VerificationType verificationType,String sendTo,User user);
    User updatePassword(User user, String newPassword);
    User saveUser(User user);
    void deleteUser(Long id);
    User updateUserRole(Long id, Role role);
    User updateUserStatus(Long id, UserStatus status);
    Page<User> searchUsers(String search, Role role, UserStatus status, Pageable pageable);
    User getUserById(Long id);


}
