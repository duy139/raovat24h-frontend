// src/components/ChangePassword.jsx
import { useState } from 'react';
import { changeUserPassword } from '../services/userService';
import styles from '../pages/UserProfile.module.css';

const ChangePassword = () => {
    const [passwords, setPasswords] = useState({ current: '', new: '', confirm: '' });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const handleChange = (e) => {
        setError('');
        setSuccess('');
        setPasswords({ ...passwords, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (passwords.new !== passwords.confirm) return setError("Mật khẩu mới không khớp.");
        if (passwords.new.length < 6) return setError("Mật khẩu mới phải có ít nhất 6 ký tự.");
        
        setLoading(true);
        setError('');
        setSuccess('');
        try {
            await changeUserPassword(passwords.current, passwords.new);
            setSuccess("Đổi mật khẩu thành công!");
            setPasswords({ current: '', new: '', confirm: '' }); // Reset form
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div>
            <h2 className={styles.contentTitle}>Thay đổi mật khẩu</h2>
            <form onSubmit={handleSubmit}>
                <div className={styles.inputGroup}><label className={styles.label}>Mật khẩu hiện tại *</label><input className={styles.input} type="password" name="current" value={passwords.current} onChange={handleChange} required /></div>
                <div className={styles.inputGroup}><label className={styles.label}>Mật khẩu mới *</label><input className={styles.input} type="password" name="new" value={passwords.new} onChange={handleChange} required /></div>
                <div className={styles.inputGroup}><label className={styles.label}>Xác nhận mật khẩu mới *</label><input className={styles.input} type="password" name="confirm" value={passwords.confirm} onChange={handleChange} required /></div>
                
                {error && <p style={{ color: 'red' }}>{error}</p>}
                {success && <p style={{ color: 'green' }}>{success}</p>}

                <button type="submit" disabled={loading} className={styles.submitButton}>{loading ? "Đang xử lý..." : "Đổi Mật Khẩu"}</button>
            </form>
        </div>
    );
};
export default ChangePassword;