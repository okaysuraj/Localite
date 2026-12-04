package com.localite.backend.security;

import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseAuthException;
import com.google.firebase.auth.FirebaseToken;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Component
public class FirebaseAuthenticationFilter extends OncePerRequestFilter {
    private final com.localite.backend.repository.UserRepository users;
    public FirebaseAuthenticationFilter(com.localite.backend.repository.UserRepository users){this.users=users;}
    private static final Logger logger = LoggerFactory.getLogger(FirebaseAuthenticationFilter.class);

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {

        String authHeader = request.getHeader("Authorization");

        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            String idToken = authHeader.substring(7);

            try {
                // Verify the ID token with Firebase
                FirebaseToken decodedToken = FirebaseAuth.getInstance().verifyIdToken(idToken, true);
                if (!Boolean.TRUE.equals(decodedToken.getClaims().get("email_verified"))) {
                    response.setStatus(403);
                    response.getWriter().write("Verify your email before continuing.");
                    return;
                }
                String firebaseUid = decodedToken.getUid();
                if(users.findByFirebaseUid(firebaseUid).filter(com.localite.backend.model.User::isBanned).isPresent()){
                    response.setStatus(403);response.getWriter().write("This account is unavailable.");return;
                }

                // Controllers resolve the Firebase UID to a database user when needed.
                UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                        firebaseUid, null, List.of());
                
                // Provisioning reads email/name only from these verified Firebase claims.
                authentication.setDetails(decodedToken);

                // Set authentication in the security context
                SecurityContextHolder.getContext().setAuthentication(authentication);

            } catch (FirebaseAuthException e) {
                // Token is invalid, expired, etc.
                response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                response.getWriter().write("Invalid or expired Firebase ID token");
                return;
            } catch (Exception e) {
                // Leave the request unauthenticated so Spring Security can reject protected routes.
                logger.error("Firebase token verification is unavailable", e);
            }
        }

        filterChain.doFilter(request, response);
    }
}
