
package com.tradeshift.portfolio.response;

import lombok.Data;

@Data
public class AuthResponse {
    private String jwt;
    private boolean success;           // instead of "status"
    private String message;
    private boolean requires2FA;       // instead of "isTwoFactorAuthEnabled"
    private String session;
}

/*public class AuthResponse {

    private String jwt;
    private boolean status;
    private String message;
    private boolean isTwoFactorAuthEnabled;
    private String session;

}*/
