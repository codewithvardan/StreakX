
import { useState } from "react";
import { signUp, signIn } from "./lib/auth";
import "./Auth.css";

function Auth() {
    const [isLogin, setIsLogin] = useState(true);

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    async function handleSubmit(e) {
        e.preventDefault();

        setMessage("");
        setError("");
        setLoading(true);

        try {
            if (isLogin) {
                await signIn(email, password);
                setMessage("Login successful!");
            } else {
                const data = await signUp(email, password);

                if (data.session) {
                    setMessage("Account created successfully!");
                } else {
                    setMessage("Account created! Please check your email to confirm your account.");
                }
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="auth-container">
            <div className="auth-card">
                <h1>STREAK<span>X</span></h1>

                <p className="subtitle">
                    Build habits. Stay consistent. Keep your streak alive.
                </p>

                <h2>{isLogin ? "Welcome Back!" : "Create Account"}</h2>

                <form onSubmit={handleSubmit}>
                    <label>Email</label>
                    <input
                        type="email"
                        placeholder="Enter your email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />

                    <label>Password</label>
                    <input
                        type="password"
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        minLength={6}
                        required
                    />

                    <button type="submit" disabled={loading}>
                        {loading
                            ? "Please wait..."
                            : isLogin
                                ? "Login"
                                : "Sign Up"}
                    </button>
                </form>

                {message && <p className="success-message">{message}</p>}
                {error && <p className="error-message">{error}</p>}

                <p className="toggle-text">
                    {isLogin ? "Don't have an account?" : "Already have an account?"}

                    <button
                        className="toggle-button"
                        onClick={() => {
                            setIsLogin(!isLogin);
                            setMessage("");
                            setError("");
                        }}
                    >
                        {isLogin ? "Sign Up" : "Login"}
                    </button>
                </p>
            </div>
        </div>
    );
}

export default Auth;
