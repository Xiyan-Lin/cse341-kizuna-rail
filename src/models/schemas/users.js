import mongoose from 'mongoose';
const userSchema = new mongoose.Schema({
    displayName: { type: String, required: true, trim: true, maxlength: 100 },
    username: { type: String, required: true, unique: true, trim: true, lowercase: true, match: /^[a-z0-9_.-]{3,40}$/ },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true, maxlength: 254, match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
    passwordHash: { type: String, required: true, select: false },
    role: { type: mongoose.Schema.Types.ObjectId, ref: 'Role', required: true }
}, { timestamps: true });
export default mongoose.model('User', userSchema);
