const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Jersey Store API',
      version: '1.0.0',
      description:
        'Forma satış sitesi backend API dokümantasyonu. Auth, ürün, kategori, sepet, sipariş, mesajlaşma, yorum ve bildirim modüllerini içerir.',
    },
    servers: [
      {
        url: `http://localhost:${process.env.PORT || 5000}`,
        description: 'Development server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Login sonrası dönen token değerini girin',
        },
      },
    },
    tags: [
      { name: 'Auth', description: 'Kayıt, giriş ve profil' },
      { name: 'Categories', description: 'Kategori işlemleri' },
      { name: 'Products', description: 'Ürün işlemleri' },
      { name: 'Cart', description: 'Sepet işlemleri' },
      { name: 'Orders', description: 'Sipariş işlemleri' },
      { name: 'Admin Orders', description: 'Sipariş yönetimi (admin)' },
      { name: 'Messages', description: 'Müşteri mesajları' },
      { name: 'Admin Messages', description: 'Mesaj yönetimi (admin)' },
      { name: 'Reviews', description: 'Ürün yorumları' },
      { name: 'Admin Reviews', description: 'Yorum yönetimi (admin)' },
      { name: 'Notifications', description: 'Bildirimler' },
      { name: 'Admin Audit', description: 'Sistem izleme ve denetim kayıtları (admin)' },
    ],
    paths: {
      // ==============================
      // AUTH
      // ==============================
      '/api/auth/register': {
        post: {
          tags: ['Auth'],
          summary: 'Yeni kullanıcı kaydı',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['name', 'email', 'password'],
                  properties: {
                    name: { type: 'string', example: 'Ali Yılmaz' },
                    email: { type: 'string', example: 'ali@example.com' },
                    password: { type: 'string', example: '123456' },
                  },
                },
              },
            },
          },
          responses: {
            201: { description: 'Kayıt başarılı, token döner' },
            400: { description: 'Validation hatası' },
          },
        },
      },
      '/api/auth/login': {
        post: {
          tags: ['Auth'],
          summary: 'Kullanıcı girişi',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['email', 'password'],
                  properties: {
                    email: { type: 'string', example: 'ali@example.com' },
                    password: { type: 'string', example: '123456' },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: 'Giriş başarılı, token döner' },
            401: { description: 'Hatalı email veya şifre' },
          },
        },
      },
      '/api/auth/me': {
        get: {
          tags: ['Auth'],
          summary: 'Giriş yapan kullanıcının profili',
          security: [{ bearerAuth: [] }],
          responses: {
            200: { description: 'Kullanıcı bilgileri' },
            401: { description: 'Token yok veya geçersiz' },
          },
        },
        put: {
          tags: ['Auth'],
          summary: 'Profil bilgilerini güncelle',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    name: { type: 'string', example: 'Ali Yıldız' },
                    email: { type: 'string', example: 'ali.yildiz@example.com' },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: 'Profil güncellendi' },
            400: { description: 'Email zaten başka hesaba ait' },
          },
        },
      },
      '/api/auth/change-password': {
        put: {
          tags: ['Auth'],
          summary: 'Şifre değiştir',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['currentPassword', 'newPassword'],
                  properties: {
                    currentPassword: { type: 'string', example: '123456' },
                    newPassword: { type: 'string', example: 'yenisifre123' },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: 'Şifre başarıyla değiştirildi' },
            401: { description: 'Mevcut şifre hatalı' },
          },
        },
      },

      // ==============================
      // CATEGORIES
      // ==============================
      '/api/categories': {
        get: {
          tags: ['Categories'],
          summary: 'Aktif kategorileri listele',
          responses: {
            200: { description: 'Kategori listesi' },
          },
        },
      },
      '/api/admin/categories': {
        post: {
          tags: ['Categories'],
          summary: 'Yeni kategori oluştur (admin)',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['name'],
                  properties: {
                    name: { type: 'string', example: 'Milli Takım Formaları' },
                    description: { type: 'string', example: 'Tüm milli takım formaları' },
                  },
                },
              },
            },
          },
          responses: {
            201: { description: 'Kategori oluşturuldu' },
            400: { description: 'Validation hatası' },
          },
        },
      },
      '/api/admin/categories/{id}': {
        put: {
          tags: ['Categories'],
          summary: 'Kategori güncelle (admin)',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    name: { type: 'string', example: 'Kulüp Formaları' },
                    description: { type: 'string', example: 'Tüm kulüp formaları' },
                    isActive: { type: 'boolean', example: true },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: 'Kategori güncellendi' },
            400: { description: 'Aynı isimde kategori mevcut' },
            404: { description: 'Kategori bulunamadı' },
          },
        },
      },

      // ==============================
      // PRODUCTS
      // ==============================
      '/api/products': {
        get: {
          tags: ['Products'],
          summary: 'Aktif ürünleri listele',
          parameters: [
            { name: 'category', in: 'query', schema: { type: 'string' }, description: 'Kategori ID filtresi' },
          ],
          responses: {
            200: { description: 'Ürün listesi' },
          },
        },
      },
      '/api/products/{id}': {
        get: {
          tags: ['Products'],
          summary: 'Ürün detayı',
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' }, description: 'Ürün ID' },
          ],
          responses: {
            200: { description: 'Ürün detay bilgileri' },
            404: { description: 'Ürün bulunamadı' },
          },
        },
      },
      '/api/admin/products': {
        post: {
          tags: ['Products'],
          summary: 'Yeni ürün oluştur (admin)',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['name', 'category', 'price', 'image', 'description'],
                  properties: {
                    name: { type: 'string', example: 'Türkiye 2024 Forma' },
                    category: { type: 'string', example: 'CATEGORY_ID' },
                    price: { type: 'number', example: 89.99, description: 'Ürün fiyatı (USD)' },
                    image: { type: 'string', example: 'https://example.com/forma.jpg' },
                    description: { type: 'string', example: 'Türkiye milli takım forması 2024' },
                    sizeStocks: { 
                      type: 'object', 
                      example: { S: 5, M: 10, L: 2, XL: 8 } 
                    },
                  },
                },
              },
            },
          },
          responses: {
            201: { description: 'Ürün oluşturuldu' },
            400: { description: 'Validation hatası' },
          },
        },
      },
      '/api/admin/products/{id}': {
        put: {
          tags: ['Products'],
          summary: 'Ürün güncelle (admin)',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    name: { type: 'string', example: 'Türkiye 2024 Deplasman Forma' },
                    category: { type: 'string', example: 'CATEGORY_ID' },
                    price: { type: 'number', example: 79.99, description: 'Ürün fiyatı (USD)' },
                    image: { type: 'string', example: 'https://example.com/forma2.jpg' },
                    description: { type: 'string', example: 'Güncellenen açıklama' },
                    sizeStocks: { 
                      type: 'object', 
                      example: { S: 2, M: 5, L: 0, XL: 4 } 
                    },
                    isActive: { type: 'boolean', example: true },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: 'Ürün güncellendi' },
            400: { description: 'Validation hatası veya geçersiz kategori' },
            404: { description: 'Ürün bulunamadı' },
          },
        },
      },

      // ==============================
      // CART
      // ==============================
      '/api/cart': {
        get: {
          tags: ['Cart'],
          summary: 'Sepetimi getir',
          security: [{ bearerAuth: [] }],
          responses: {
            200: { description: 'Sepet içeriği ve özet (itemCount, subtotal)' },
          },
        },
        delete: {
          tags: ['Cart'],
          summary: 'Tüm sepeti temizle',
          security: [{ bearerAuth: [] }],
          responses: {
            200: { description: 'Sepet temizlendi' },
          },
        },
      },
      '/api/cart/items': {
        post: {
          tags: ['Cart'],
          summary: 'Sepete ürün ekle',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['product', 'quantity', 'size'],
                  properties: {
                    product: { type: 'string', example: 'PRODUCT_ID' },
                    quantity: { type: 'integer', example: 2, minimum: 1 },
                    size: { type: 'string', example: 'M', enum: ['S', 'M', 'L', 'XL'] },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: 'Ürün sepete eklendi' },
            400: { description: 'Stok yetersiz veya ürün pasif' },
          },
        },
      },
      '/api/cart/items/{productId}': {
        put: {
          tags: ['Cart'],
          summary: 'Sepetteki ürünün adetini güncelle',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'productId', in: 'path', required: true, schema: { type: 'string' } },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['quantity'],
                  properties: {
                    quantity: { type: 'integer', example: 3, minimum: 1 },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: 'Adet güncellendi' },
            400: { description: 'Stok yetersiz' },
          },
        },
        delete: {
          tags: ['Cart'],
          summary: 'Ürünü sepetten çıkar',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'productId', in: 'path', required: true, schema: { type: 'string' } },
          ],
          responses: {
            200: { description: 'Ürün sepetten çıkarıldı' },
            404: { description: 'Ürün sepette yok' },
          },
        },
      },

      // ==============================
      // ORDERS
      // ==============================
      '/api/orders': {
        post: {
          tags: ['Orders'],
          summary: 'Manuel sipariş oluştur (item listesiyle)',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['items', 'shippingAddress'],
                  properties: {
                    items: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          product: { type: 'string', example: 'PRODUCT_ID' },
                          quantity: { type: 'integer', example: 1 },
                          size: { type: 'string', example: 'L', enum: ['S', 'M', 'L', 'XL'] },
                        },
                      },
                    },
                    shippingAddress: {
                      type: 'object',
                      properties: {
                        address: { type: 'string', example: 'Atatürk Cad. No:1' },
                        city: { type: 'string', example: 'İstanbul' },
                        postalCode: { type: 'string', example: '34000' },
                      },
                    },
                  },
                },
              },
            },
          },
          responses: {
            201: { description: 'Sipariş oluşturuldu' },
            400: { description: 'Stok yetersiz veya ürün hatası' },
          },
        },
        get: {
          tags: ['Orders'],
          summary: 'Kendi siparişlerimi listele',
          security: [{ bearerAuth: [] }],
          responses: {
            200: { description: 'Sipariş listesi' },
          },
        },
      },
      '/api/orders/from-cart': {
        post: {
          tags: ['Orders'],
          summary: 'Sepetten sipariş oluştur',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['shippingAddress'],
                  properties: {
                    shippingAddress: {
                      type: 'object',
                      properties: {
                        address: { type: 'string', example: 'Atatürk Cad. No:1' },
                        city: { type: 'string', example: 'İstanbul' },
                        postalCode: { type: 'string', example: '34000' },
                      },
                    },
                  },
                },
              },
            },
          },
          responses: {
            201: { description: 'Sepetten sipariş oluşturuldu, sepet temizlendi' },
            400: { description: 'Sepet boş veya stok yetersiz' },
          },
        },
      },
      '/api/orders/{id}': {
        get: {
          tags: ['Orders'],
          summary: 'Sipariş detayı (kendi siparişim)',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          ],
          responses: {
            200: { description: 'Sipariş detay bilgileri' },
            404: { description: 'Sipariş bulunamadı' },
          },
        },
      },

      // ==============================
      // ADMIN ORDERS
      // ==============================
      '/api/admin/orders': {
        get: {
          tags: ['Admin Orders'],
          summary: 'Tüm siparişleri listele',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'status', in: 'query', schema: { type: 'string', enum: ['pending', 'processing', 'ordered', 'shipped', 'delivered', 'cancelled'] } },
          ],
          responses: {
            200: { description: 'Sipariş listesi' },
          },
        },
      },
      '/api/admin/orders/{id}/process': {
        put: {
          tags: ['Admin Orders'],
          summary: 'Siparişi işleme al (pending → processing)',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          ],
          requestBody: {
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    note: { type: 'string', example: 'Sipariş hazırlanıyor' },
                  },
                },
              },
            },
          },
          responses: { 200: { description: 'Durum güncellendi' } },
        },
      },
      '/api/admin/orders/{id}/confirm': {
        put: {
          tags: ['Admin Orders'],
          summary: 'Sipariş verildi (processing → ordered)',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          ],
          requestBody: {
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    note: { type: 'string', example: 'Tedarikçiye sipariş verildi' },
                  },
                },
              },
            },
          },
          responses: { 200: { description: 'Durum güncellendi' } },
        },
      },
      '/api/admin/orders/{id}/ship': {
        put: {
          tags: ['Admin Orders'],
          summary: 'Kargola (ordered → shipped)',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['trackingNumber', 'shippingCompany'],
                  properties: {
                    trackingNumber: { type: 'string', example: 'TR123456789' },
                    shippingCompany: { type: 'string', example: 'Yurtiçi Kargo' },
                    note: { type: 'string', example: 'Kargoya verildi' },
                  },
                },
              },
            },
          },
          responses: { 200: { description: 'Durum güncellendi' } },
        },
      },
      '/api/admin/orders/{id}/deliver': {
        put: {
          tags: ['Admin Orders'],
          summary: 'Teslim edildi (shipped → delivered)',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          ],
          requestBody: {
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    note: { type: 'string', example: 'Teslim edildi' },
                  },
                },
              },
            },
          },
          responses: { 200: { description: 'Durum güncellendi' } },
        },
      },
      '/api/admin/orders/{id}/cancel': {
        put: {
          tags: ['Admin Orders'],
          summary: 'Sipariş iptal (stoklar geri eklenir)',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          ],
          requestBody: {
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    note: { type: 'string', example: 'Müşteri talebiyle iptal' },
                  },
                },
              },
            },
          },
          responses: { 200: { description: 'Sipariş iptal edildi, stoklar geri eklendi' } },
        },
      },

      // ==============================
      // MESSAGES
      // ==============================
      '/api/messages': {
        post: {
          tags: ['Messages'],
          summary: 'Yeni konuşma başlat',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['text'],
                  properties: {
                    subject: { type: 'string', example: 'Sipariş hakkında' },
                    text: { type: 'string', example: 'Merhaba, siparişim ne zaman kargoya verilecek?' },
                  },
                },
              },
            },
          },
          responses: {
            201: { description: 'Konuşma başlatıldı' },
          },
        },
        get: {
          tags: ['Messages'],
          summary: 'Kendi konuşmalarımı listele',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
          ],
          responses: {
            200: { description: 'Konuşma listesi (paginated)' },
          },
        },
      },
      '/api/messages/{id}': {
        get: {
          tags: ['Messages'],
          summary: 'Konuşma detayı',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          ],
          responses: {
            200: { description: 'Konuşma detay ve mesajlar' },
          },
        },
      },
      '/api/messages/{id}/reply': {
        post: {
          tags: ['Messages'],
          summary: 'Mevcut konuşmaya cevap yaz',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['text'],
                  properties: {
                    text: { type: 'string', example: 'Teşekkür ederim, bekliyorum.' },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: 'Mesaj gönderildi' },
          },
        },
      },

      // ==============================
      // ADMIN MESSAGES
      // ==============================
      '/api/admin/messages': {
        get: {
          tags: ['Admin Messages'],
          summary: 'Tüm konuşmaları listele',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
            { name: 'closed', in: 'query', schema: { type: 'string', enum: ['true', 'false'] } },
          ],
          responses: {
            200: { description: 'Konuşma listesi (paginated)' },
          },
        },
      },
      '/api/admin/messages/{id}': {
        get: {
          tags: ['Admin Messages'],
          summary: 'Konuşma detayı (admin)',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          ],
          responses: {
            200: { description: 'Konuşma detay ve mesajlar' },
          },
        },
      },
      '/api/admin/messages/{id}/reply': {
        post: {
          tags: ['Admin Messages'],
          summary: 'Admin cevap yaz',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['text'],
                  properties: {
                    text: { type: 'string', example: 'Siparişiniz yarın kargoya verilecektir.' },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: 'Cevap gönderildi' },
          },
        },
      },

      // ==============================
      // REVIEWS
      // ==============================
      '/api/products/{id}/reviews': {
        get: {
          tags: ['Reviews'],
          summary: 'Ürün yorumlarını listele (public)',
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' }, description: 'Ürün ID' },
            { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
          ],
          responses: {
            200: { description: 'Yorum listesi + averageRating + reviewCount' },
          },
        },
        post: {
          tags: ['Reviews'],
          summary: 'Ürüne yorum ekle',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' }, description: 'Ürün ID' },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['rating', 'comment'],
                  properties: {
                    rating: { type: 'integer', example: 5, minimum: 1, maximum: 5 },
                    comment: { type: 'string', example: 'Harika bir forma, kalitesi çok iyi!' },
                  },
                },
              },
            },
          },
          responses: {
            201: { description: 'Yorum eklendi' },
            400: { description: 'Zaten yorum yapmışsınız' },
          },
        },
        put: {
          tags: ['Reviews'],
          summary: 'Kendi yorumumu güncelle',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' }, description: 'Ürün ID' },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    rating: { type: 'integer', example: 4, minimum: 1, maximum: 5 },
                    comment: { type: 'string', example: 'Güncellendi: kumaş kalitesi iyi' },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: 'Yorum güncellendi' },
          },
        },
      },

      // ==============================
      // ADMIN REVIEWS
      // ==============================
      '/api/admin/reviews': {
        get: {
          tags: ['Admin Reviews'],
          summary: 'Tüm yorumları listele',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'product', in: 'query', schema: { type: 'string' }, description: 'Ürün ID filtresi' },
            { name: 'isActive', in: 'query', schema: { type: 'string', enum: ['true', 'false'] } },
            { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
          ],
          responses: {
            200: { description: 'Yorum listesi (paginated)' },
          },
        },
      },
      '/api/admin/reviews/{id}': {
        delete: {
          tags: ['Admin Reviews'],
          summary: 'Yorumu pasife al (soft delete)',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          ],
          responses: {
            200: { description: 'Yorum pasife alındı' },
          },
        },
      },

      // ==============================
      // NOTIFICATIONS
      // ==============================
      '/api/notifications': {
        get: {
          tags: ['Notifications'],
          summary: 'Bildirimlerimi listele',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'unread', in: 'query', schema: { type: 'string', enum: ['true'] }, description: 'Sadece okunmamışlar' },
            { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
          ],
          responses: {
            200: { description: 'Bildirim listesi + unreadCount' },
          },
        },
      },
      '/api/notifications/unread-count': {
        get: {
          tags: ['Notifications'],
          summary: 'Okunmamış bildirim sayısı (badge)',
          security: [{ bearerAuth: [] }],
          responses: {
            200: { description: '{ unreadCount: N }' },
          },
        },
      },
      '/api/notifications/{id}/read': {
        put: {
          tags: ['Notifications'],
          summary: 'Tek bildirimi okundu yap',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          ],
          responses: {
            200: { description: 'Bildirim okundu olarak işaretlendi' },
          },
        },
      },
      '/api/notifications/read-all': {
        put: {
          tags: ['Notifications'],
          summary: 'Tüm bildirimleri okundu yap',
          security: [{ bearerAuth: [] }],
          responses: {
            200: { description: 'Tüm bildirimler okundu olarak işaretlendi' },
          },
        },
      },

      // ==============================
      // ADMIN AUDIT LOGS
      // ==============================
      '/api/admin/audit-logs': {
        get: {
          tags: ['Admin Audit'],
          summary: 'Tüm audit loglarını listele',
          description: 'Sistemdeki kritik işlemleri (login, sipariş, ürün ekleme vb.) listeler. Sadece admin erişebilir.',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'action', in: 'query', schema: { type: 'string' }, description: 'Aksiyon tipine göre filtrele (örn: LOGIN_SUCCESS, ORDER_CREATED)' },
            { name: 'actor', in: 'query', schema: { type: 'string' }, description: 'Kullanıcı ID göre filtrele' },
            { name: 'entityType', in: 'query', schema: { type: 'string', enum: ['User', 'Category', 'Product', 'Order', 'Cart', 'Conversation', 'Review', 'Notification'] }, description: 'Objeye göre filtrele' },
            { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
          ],
          responses: {
            200: { description: 'Audit log listesi (paginated)' },
          },
        },
      },
      '/api/admin/audit-logs/{id}': {
        get: {
          tags: ['Admin Audit'],
          summary: 'Tek audit log detayı',
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          ],
          responses: {
            200: { description: 'Audit log detayı' },
            404: { description: 'Audit log bulunamadı' },
          },
        },
      },
    },
  },
  apis: [], // inline tanım kullandığımız için boş
};

const specs = swaggerJsdoc(options);

module.exports = specs;
