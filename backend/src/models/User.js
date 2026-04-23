const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

/**
 * Kullanıcı modeli.
 * - İlk kayıt olan kullanıcı otomatik admin olur (authController'da kontrol edilir)
 * - Şifreler kaydedilmeden önce bcryptjs ile hashlenir
 * - isActive false olursa kullanıcı login olamaz
 */
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'İsim alanı zorunludur'],
      trim: true,
      maxlength: [50, 'İsim en fazla 50 karakter olabilir'],
    },
    email: {
      type: String,
      required: [true, 'Email alanı zorunludur'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^[\w.-]+@[\w.-]+\.\w{2,}$/,
        'Lütfen geçerli bir email adresi girin',
      ],
    },
    password: {
      type: String,
      required: [true, 'Şifre alanı zorunludur'],
      minlength: [6, 'Şifre en az 6 karakter olmalıdır'],
      select: false,
    },
    role: {
      type: String,
      enum: ['admin', 'customer'],
      default: 'customer',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

/**
 * Kaydetmeden önce şifreyi hashle.
 * Sadece şifre değiştiyse çalışır.
 *
 * NOT: async fonksiyon kullanıldığında next() çağrılmaz —
 * Mongoose async middleware'lerde Promise dönüşünü otomatik yönetir.
 */
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

/**
 * Girilen şifreyi veritabanındaki hashli şifreyle karşılaştırır.
 */
userSchema.methods.matchPassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);