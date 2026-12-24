// DersPusula Studio - 1-12. Sınıf Tam Müfredat & Sınav Motoru
window.DP_CURRICULUM = (function () {
  const DATA = {
    1: {
      label: "1. Sınıf",
      sections: {
        GENEL: {
          title: "1. Sınıf Dersleri",
          subjects: {
            "Türkçe": ["Sesleri Tanıma ve Okuma", "Hece ve Kelime Bilgisi", "Cümle Bilgisi", "Okuduğunu Anlama", "Büyük Harflerin Kullanımı", "Noktalama İşaretleri"],
            "Matematik": ["Uzamsal İlişkiler", "Doğal Sayılar (0-20)", "Toplama İşlemi", "Çıkarma İşlemi", "Kesirler (Bütün-Yarım)", "Zaman Ölçme", "Paralarımız", "Geometrik Cisimler ve Şekiller", "Uzunluk ve Sıvı Ölçme"],
            "Hayat Bilgisi": ["Okulumuzda Hayat", "Evimizde Hayat", "Sağlıklı Hayat", "Güvenli Hayat", "Ülkemizde Hayat", "Doğada Hayat"]
          }
        }
      }
    },
    2: {
      label: "2. Sınıf",
      sections: {
        GENEL: {
          title: "2. Sınıf Dersleri",
          subjects: {
            "Türkçe": ["Harf ve Hece Bilgisi", "Eş ve Zıt Anlamlı Kelimeler", "Okuma Anlama", "Yazım Kuralları", "Noktalama İşaretleri", "Metin Türleri"],
            "Matematik": ["Doğal Sayılar (100'e Kadar)", "Ritmik Saymalar", "Toplama ve Çıkarma İşlemi", "Çarpma İşlemi", "Bölme İşlemi", "Kesirler (Bütün-Yarım-Çeyrek)", "Zaman ve Para Ölçme", "Geometrik Şekiller ve Örüntüler", "Uzunluk ve Tartma"],
            "Hayat Bilgisi": ["Okulumuzda Hayat", "Evimizde Hayat", "Sağlıklı Hayat", "Güvenli Hayat", "Ülkemizde Hayat", "Doğada Hayat"],
            "İngilizce": ["Words & Friends", "In the Classroom", "Numbers (1-10)", "Colors", "At the Playground", "Body Parts", "Pets", "Fruits", "Animals"]
          }
        }
      }
    },
    3: {
      label: "3. Sınıf",
      sections: {
        GENEL: {
          title: "3. Sınıf Dersleri",
          subjects: {
            "Türkçe": ["Sözcükte Anlam", "Cümlede Anlam", "Parçada Anlam", "Adlar (İsimler)", "Ön Adlar (Sıfatlar)", "Yazım ve Noktalama", "Görsel Okuma"],
            "Matematik": ["Üç Basamaklı Doğal Sayılar", "Toplama ve Çıkarma İşlemleri", "Çarpma İşlemi", "Bölme İşlemi", "Kesirler", "Zaman Ölçme", "Paralarımız", "Tartma ve Sıvı Ölçme", "Geometrik Cisimler ve Şekiller", "Çevre ve Alan Ölçme", "Veri Toplama ve Değerlendirme"],
            "Fen Bilimleri": ["Gezegenimizi Tanıyalım", "Beş Duyumuz", "Kuvveti Tanıyalım", "Maddeyi Tanıyalım", "Çevremizdeki Işık ve Sesler", "Canlılar Dünyasına Yolculuk", "Elektrikli Araçlar"],
            "Hayat Bilgisi": ["Okulumuzda Hayat", "Evimizde Hayat", "Sağlıklı Hayat", "Güvenli Hayat", "Ülkemizde Hayat", "Doğada Hayat"],
            "İngilizce": ["Greeting", "My Family", "People I Love", "Feelings", "Toys and Games", "My House", "In My City", "Transportation", "Weather", "Nature"]
          }
        }
      }
    },
    4: {
      label: "4. Sınıf",
      sections: {
        GENEL: {
          title: "4. Sınıf Dersleri",
          subjects: {
            "Türkçe": ["Sözcükte Anlam", "Deyimler ve Atasözleri", "Cümlede Anlam", "Parçada Anlam", "İsim, Sıfat ve Zamir", "Yazım Kuralları", "Noktalama İşaretleri"],
            "Matematik": ["4-5-6 Basamaklı Doğal Sayılar", "Doğal Sayılarla Toplama ve Çıkarma", "Çarpma İşlemi", "Bölme İşlemi", "Kesirler ve Kesirlerle İşlemler", "Zaman Ölçme", "Veri Toplama (Sütun Grafiği)", "Üçgen, Kare ve Dikdörtgen", "Açılar ve Simetri", "Uzunluk, Çevre ve Alan", "Tartma ve Sıvı Ölçme"],
            "Fen Bilimleri": ["Yer Kabuğu ve Dünya'mızın Hareketleri", "Besinlerimiz", "Kuvvetin Etkileri", "Maddenin Özellikleri", "Aydınlatma ve Ses Teknolojileri", "İnsan ve Çevre", "Basit Elektrik Devreleri"],
            "Sosyal Bilgiler": ["Birey ve Toplum", "Kültür ve Miras", "İnsanlar, Yerler ve Çevreler", "Bilim, Teknoloji ve Toplum", "Üretim, Dağıtım ve Tüketim", "Etkin Vatandaşlık", "Küresel Bağlantılar"],
            "İngilizce": ["Classroom Rules", "Nationality", "Cartoon Characters", "Free Time", "My Day", "Fun with Science", "Jobs", "My Clothes", "My Friends", "Food and Drinks"]
          }
        }
      }
    },
    5: {
      label: "5. Sınıf",
      sections: {
        GENEL: {
          title: "5. Sınıf Dersleri",
          subjects: {
            "Türkçe": ["Sözcükte Anlam", "Söz Grupları (Deyim-Atasözü)", "Cümlede Anlam", "Parçada Anlam", "Ses Bilgisi", "Kök ve Ekler", "Yazım Kuralları", "Noktalama İşaretleri", "Metin Türleri"],
            "Matematik": ["Milyonlar ve Örüntüler", "Doğal Sayılarla İşlemler", "Kesirler", "Kesirlerle İşlemler", "Ondalık Gösterim", "Yüzdeler", "Temel Geometrik Kavramlar", "Üçgenler ve Dörtgenler", "Veri Toplama ve Değerlendirme", "Uzunluk, Zaman ve Alan Ölçme", "Geometrik Cisimler"],
            "Fen Bilimleri": ["Güneş, Dünya ve Ay", "Canlılar Dünyası", "Kuvvetin Ölçülmesi ve Sürtünme", "Madde ve Değişim", "Işığın Yayılması", "İnsan ve Çevre", "Elektrik Devre Elemanları"],
            "Sosyal Bilgiler": ["Birey ve Toplum", "Kültür ve Miras", "İnsanlar, Yerler ve Çevreler", "Bilim, Teknoloji ve Toplum", "Üretim, Dağıtım ve Tüketim", "Etkin Vatandaşlık", "Küresel Bağlantılar"],
            "İngilizce": ["Hello!", "My Town", "Games and Hobbies", "My Daily Routine", "Health", "Movies", "Party Time", "Fitness", "The Animal Shelter", "Festivals"],
            "Din Kültürü": ["Allah İnancı", "Ramazan ve Oruç", "Adap ve Nezaket", "Hz. Muhammed ve Aile Hayatı", "Çevremizde Dinin İzleri"]
          }
        }
      }
    },
    6: {
      label: "6. Sınıf",
      sections: {
        GENEL: {
          title: "6. Sınıf Dersleri",
          subjects: {
            "Türkçe": ["Sözcükte Anlam", "Cümlede Anlam", "Parçada Anlam", "Sözcükte Yapı (Ekler)", "İsimler ve İsim Tamlamaları", "Sıfatlar ve Zamirler", "Edat, Bağlaç ve Ünlem", "Yazım ve Noktalama", "Söz Sanatları"],
            "Matematik": ["Üslü İfadeler ve İşlem Önceliği", "Çarpanlar, Katlar ve Bölünebilme", "Kümeler", "Tam Sayılar", "Kesirlerle İşlemler", "Ondalık Gösterim", "Oran", "Cebirsel İfadeler", "Veri Analizi", "Açılar", "Alan Ölçme", "Çember", "Geometrik Cisimler ve Sıvı Ölçme"],
            "Fen Bilimleri": ["Güneş Sistemi ve Tutulmalar", "Vücudumuzdaki Sistemler", "Kuvvet ve Hareket", "Madde ve Isı", "Ses ve Özellikleri", "Vücudumuzdaki Sistemler ve Sağlığı", "Elektriğin İletimi"],
            "Sosyal Bilgiler": ["Biz ve Değerlerimiz", "Tarihe Yolculuk", "Yeryüzünde Yaşam", "Bilim ve Teknoloji Hayatımızda", "Üretiyorum, Tüketiyorum, Bilinçliyim", "Yönetime Katılıyorum", "Uluslararası İlişkilerimiz"],
            "İngilizce": ["Life", "Yummy Breakfast", "Downtown", "Weather and Emotions", "At the Fair", "Occupations", "Holidays", "Bookworms", "Saving the Planet", "Democracy"],
            "Din Kültürü": ["Peygamber ve İlahi Kitap İnancı", "Namaz", "Zararlı Alışkanlıklar", "Hz. Muhammed'in Hayatı", "Temel Değerlerimiz"]
          }
        }
      }
    },
    7: {
      label: "7. Sınıf",
      sections: {
        GENEL: {
          title: "7. Sınıf Dersleri",
          subjects: {
            "Türkçe": ["Sözcükte Anlam", "Cümlede Anlam", "Parçada Anlam", "Fiiller (Kip ve Kişi)", "Ek Fiil ve Fiilde Yapı", "Zarflar", "Anlatım Bozuklukları", "Yazım ve Noktalama", "Metin Türleri ve Söz Sanatları"],
            "Matematik": ["Tam Sayılarla İşlemler", "Rasyonel Sayılar", "Rasyonel Sayılarla İşlemler", "Cebirsel İfadeler", "Eşitlik ve Denklem", "Oran ve Orantı", "Yüzdeler", "Doğrular ve Açılar", "Çokgenler", "Çember ve Daire", "Veri Analizi", "Cisimlerin Farklı Yönlerden Görünümleri"],
            "Fen Bilimleri": ["Güneş Sistemi ve Ötesi", "Hücre ve Bölünmeler", "Kuvvet ve Enerji", "Saf Madde ve Karışımlar", "Işığın Madde ile Etkileşimi", "Canlılarda Üreme, Büyüme ve Gelişme", "Elektrik Devreleri"],
            "Sosyal Bilgiler": ["İletişim ve İnsan İlişkileri", "Türk Tarihinde Yolculuk", "Ülkemizde Nüfus", "Zaman İçinde Bilim", "Ekonomi ve Sosyal Hayat", "Yaşayan Demokrasi", "Ülkeler Arası Köprüler"],
            "İngilizce": ["Appearance and Personality", "Sports", "Biographies", "Wild Animals", "Television", "Celebrations", "Dreams", "Public Buildings", "Environment", "Planets"],
            "Din Kültürü": ["Melek ve Ahiret İnancı", "Hac ve Kurban", "Ahlaki Davranışlar", "Allah'ın Kulu ve Elçisi Hz. Muhammed", "İslam Düşüncesinde Yorumlar"]
          }
        }
      }
    },
    8: {
      label: "8. Sınıf (LGS)",
      isLGS: true,
      sections: {
        LGS: {
          title: "LGS Sınav Dersleri",
          subjects: {
            "Matematik": ["Çarpanlar ve Katlar", "Üslü İfadeler", "Kareköklü İfadeler", "Veri Analizi", "Basit Olayların Olma Olasılığı", "Cebirsel İfadeler ve Özdeşlikler", "Doğrusal Denklemler", "Eşitsizlikler", "Üçgenler", "Eşlik ve Benzerlik", "Dönüşüm Geometrisi", "Geometrik Cisimler"],
            "Türkçe": ["Sözcükte Anlam", "Cümlede Anlam", "Paragraf ve Anlam", "Fiilimsiler", "Cümlenin Ögeleri", "Fiilde Çatı", "Cümle Türleri", "Anlatım Bozuklukları", "Yazım Kuralları", "Noktalama İşaretleri", "Metin Türleri ve Söz Sanatları", "Sözel Mantık ve Görsel Okuma"],
            "Fen Bilimleri": ["Mevsimler ve İklim", "DNA ve Genetik Kod", "Basınç", "Madde ve Endüstri", "Basit Makineler", "Enerji Dönüşümleri ve Çevre Bilimi", "Elektrik Yükleri ve Elektrik Enerjisi"],
            "T.C. İnkılap Tarihi": ["Bir Kahraman Doğuyor", "Milli Uyanış: Bağımsızlık Yolunda", "Milli Bir Destan: Ya İstiklal Ya Ölüm", "Atatürkçülük ve Çağdaşlaşan Türkiye", "Demokratikleşme Çabaları", "Atatürk Dönemi Türk Dış Politikası", "Atatürk'ün Ölümü ve Sonrası"],
            "İngilizce": ["Friendship", "Teen Life", "In the Kitchen", "On the Phone", "The Internet", "Adventures", "Tourism", "Chores", "Science", "Natural Forces"],
            "Din Kültürü": ["Kader İnancı", "Zekât ve Sadaka", "Din ve Hayat", "Hz. Muhammed'in Örnekliği", "Kur'an-ı Kerim ve Özellikleri"]
          }
        }
      }
    },
    9: {
      label: "9. Sınıf",
      sections: {
        GENEL: {
          title: "9. Sınıf Dersleri",
          subjects: {
            "Matematik": ["Mantık", "Kümeler", "Sayı Kümeleri ve Bölünebilme", "Birinci Dereceden Denklem ve Eşitsizlikler", "Mutlak Değer", "Üslü ve Köklü İfadeler", "Oran-Orantı ve Problemler", "Üçgenler (Açılar, Eşlik, Benzerlik, Dik Üçgen, Alan)", "Veri"],
            "Türk Dili ve Edebiyatı": ["Edebiyata Giriş", "Hikâye", "Şiir", "Masal ve Fabl", "Roman", "Tiyatro", "Biyografi ve Otobiyografi", "Mektup ve E-posta", "Günlük ve Blog", "Sözcük Türleri ve Dil Bilgisi"],
            "Fizik": ["Fizik Bilimine Giriş", "Madde ve Özellikleri", "Hareket ve Kuvvet", "Enerji", "Isı ve Sıcaklık", "Elektrostatik"],
            "Kimya": ["Kimya Bilimi", "Atom ve Periyodik Sistem", "Kimyasal Türler Arası Etkileşimler", "Maddenin Halleri", "Doğa ve Kimya"],
            "Biyoloji": ["Yaşam Bilimi Biyoloji", "Canlıların Temel Bileşenleri", "Hücre", "Canlılar Dünyası"],
            "Tarih": ["Tarih ve Zaman", "İnsanlığın İlk Dönemleri", "Orta Çağ'da Dünya", "İlk ve Orta Çağlarda Türk Dünyası", "İslam Medeniyetinin Doğuşu", "Türklerin İslamiyet'i Kabulü"],
            "Coğrafya": ["Doğa ve İnsan", "Dünya'nın Şekli ve Hareketleri", "Coğrafi Konum ve Harita Bilgisi", "Atmosfer ve İklim", "Yerleşmeler ve Bölge Kavramı", "Çevre ve Toplum"],
            "İngilizce": ["Studying Abroad", "My Environment", "Movies", "Human in Nature", "Inspirational People", "Bridging Cultures", "World Heritage", "Emergency and Health Problems", "Invitations and Celebrations", "Television and Social Media"]
          }
        }
      }
    },
    10: {
      label: "10. Sınıf",
      sections: {
        GENEL: {
          title: "10. Sınıf Dersleri",
          subjects: {
            "Matematik": ["Sayma ve Olasılık (Permütasyon-Kombinasyon-Binom)", "Fonksiyonlar", "Polinomlar", "İkinci Dereceden Denklemler ve Karmaşık Sayılar", "Dörtgenler ve Çokgenler", "Uzay Geometri (Katı Cisimler)"],
            "Türk Dili ve Edebiyatı": ["Edebiyat-Tarih İlişkisi ve Dilin Gelişimi", "Hikâye (Dede Korkut, Halk Hikâyesi, Mesnevi)", "Şiir (İslamiyet Öncesi, Halk ve Divan Şiiri)", "Destan ve Efsane", "Roman", "Tiyatro", "Anı, Haber Metni ve Gezi Yazısı", "Fiilimsiler, İsim Tamlamaları ve Cümle Türleri"],
            "Fizik": ["Elektrik ve Manyetizma", "Basınç ve Kaldırma Kuvveti", "Dalgalar", "Optik"],
            "Kimya": ["Kimyanın Temel Kanunları ve Kimyasal Hesaplamalar", "Karışımlar", "Asitler, Bazlar ve Tuzlar", "Kimya Her Yerde"],
            "Biyoloji": ["Hücre Bölünmeleri (Mitoz-Mayoz)", "Kalıtımın Genel İlkeleri", "Ekosistem Ekolojisi ve Güncel Çevre Sorunları"],
            "Tarih": ["Yerleşme ve Devletleşme Sürecinde Selçuklu Türkiyesi", "Beylikten Devlete Osmanlı Siyaseti", "Devletleşme Sürecinde Savaşçılar ve Askerler", "Osmanlı Medeniyeti", "Dünya Gücü Osmanlı", "Sultan ve Osmanlı Merkez Teşkilatı"],
            "Coğrafya": ["Dünya'nın Tektonik Oluşumu ve İç/Dış Kuvvetler", "Su, Toprak ve Bitki Varlığı", "Nüfus ve Göçler", "Ekonomik Faaliyetler", "Doğal Afetler"],
            "Felsefe": ["Felsefeyi Tanıma", "Felsefe ile Düşünme", "Felsefenin Temel Konuları (Varlık, Bilgi, Bilim, Ahlak, Din, Siyaset, Sanat)", "Felsefi Okuma ve Yazma"],
            "İngilizce": ["School Life", "Plans", "Legendary Figure", "Traditions", "Travel", "Helpful Tips", "Food and Festivals", "Digital Era", "Modern Heroes", "Shopping"]
          }
        }
      }
    },
    11: {
      label: "11. Sınıf",
      sections: {
        GENEL: {
          title: "11. Sınıf Dersleri",
          subjects: {
            "Matematik": ["Trigonometri", "Analitik Geometri", "Fonksiyonlarda Uygulamalar", "İkinci Dereceden Denklem ve Eşitsizlik Sistemleri", "Çember ve Daire", "Uzay Geometri (Silindir, Koni, Küre)", "Koşullu Olasılık"],
            "Türk Dili ve Edebiyatı": ["Edebiyat ve Toplum", "Hikâye (Cumhuriyet Dönemi)", "Şiir (Tanzimat, Servetifünun, Fecriati, Milli Edebiyat)", "Makale, Sohbet ve Fıkra", "Roman", "Tiyatro", "Eleştiri, Mülakat ve Röportaj", "Cümlenin Ögeleri ve Anlatım Bozuklukları"],
            "Fizik": ["Vektörler ve Bağıl Hareket", "Newton'un Hareket Yasaları", "Bir Boyutta Sabit İvmeli Hareket ve Atışlar", "Enerji ve Hareket", "İtme ve Çizgisel Momentum", "Tork, Denge ve Kütle Merkezi", "Basit Makineler", "Elektrik Alan, Potansiyel ve Sığa", "Manyetizma ve Elektromanyetik İndüklenme", "Alternatif Akım ve Transformatörler"],
            "Kimya": ["Modern Atom Teorisi", "Gazlar", "Sıvı Çözeltiler ve Çözünürlük", "Kimyasal Tepkimelerde Enerji", "Kimyasal Tepkimelerde Hız", "Kimyasal Tepkimelerde Denge (Asit-Baz, Kçç)"],
            "Biyoloji": ["Sinir Sistemi, Endokrin Sistem ve Duyu Organları", "Destek ve Hareket Sistemi", "Sindirim Sistemi", "Dolaşım ve Bağışıklık Sistemi", "Solunum Sistemi", "Üriner Sistem", "Üreme Sistemi ve Embriyonik Gelişim", "Komünite ve Popülasyon Ekolojisi"],
            "Tarih": ["Değişen Dünya Dengeleri Karşısında Osmanlı", "Değişim Çağında Avrupa ve Osmanlı", "Uluslararası İlişkilerde Denge Stratejisi", "Devrimler Çağında Değişen Devlet-Toplum İlişkileri", "Sermaye ve Emek", "XIX. ve XX. Yüzyılda Değişen Gündelik Hayat"],
            "Coğrafya": ["Biyoçeşitlilik ve Ekosistemler", "Nüfus Politikaları ve Şehirler", "Türkiye'de Ekonomi (Tarım, Hayvancılık, Maden, Sanayi)", "Kültür Bölgeleri ve Küresel Ticaret", "Çevre ve Toplum"],
            "Felsefe": ["MÖ 6. YY - MS 2. YY Felsefesi", "MS 2. YY - MS 15. YY Felsefesi", "15-17. YY Felsefesi", "18-19. YY Felsefesi", "20. YY Felsefesi"]
          }
        }
      }
    },
    12: {
      label: "12. Sınıf (TYT + AYT)",
      isYKS: true,
      sections: {
        TYT: {
          title: "TYT (Temel Yeterlilik Testi)",
          subjects: {
            "TYT Türkçe": ["Sözcükte Anlam", "Cümlede Anlam", "Paragraf (Ana Düşünce-Yardımcı Düşünce-Yapı)", "Ses Bilgisi", "Yazım Kuralları", "Noktalama İşaretleri", "Sözcükte Yapı", "İsim, Sıfat, Zamir, Zarf", "Edat, Bağlaç, Ünlem", "Fiiller ve Fiilimsiler", "Cümlenin Ögeleri", "Cümle Türleri", "Anlatım Bozuklukları"],
            "TYT Matematik": ["Temel Kavramlar", "Sayı Basamakları", "Bölme ve Bölünebilme", "EBOB - EKOK", "Rasyonel Sayılar", "Basit Eşitsizlikler ve Mutlak Değer", "Üslü Sayılar", "Köklü Sayılar", "Çarpanlara Ayırma", "Oran - Orantı", "Sayı ve Kesir Problemleri", "Yaş, İşçi, Hareket, Yüzde, Kar-Zarar, Karışım, Grafik Problemleri", "Kümeler ve Mantık", "Fonksiyonlar", "Polinomlar", "Permütasyon, Kombinasyon, Binom ve Olasılık", "Veri ve İstatistik"],
            "TYT Geometri": ["Doğruda ve Üçgende Açılar", "Dik ve Özel Üçgenler", "Üçgende Açıortay, Kenarortay, Eşlik ve Benzerlik", "Üçgende Alan", "Çokgenler ve Dörtgenler", "Çember ve Daire", "Analitik Geometri (Nokta ve Doğru)", "Katı Cisimler"],
            "TYT Fizik": ["Fizik Bilimine Giriş", "Madde ve Özellikleri", "Hareket ve Kuvvet", "İş, Güç ve Enerji", "Isı, Sıcaklık ve Genleşme", "Basınç ve Kaldırma Kuvveti", "Elektrostatik ve Elektrik Akımı", "Mıknatıslar", "Dalgalar", "Optik"],
            "TYT Kimya": ["Kimya Bilimi", "Atom ve Periyodik Sistem", "Kimyasal Türler Arası Etkileşimler", "Maddenin Halleri", "Doğa ve Kimya", "Kimyanın Temel Kanunları ve Mol", "Karışımlar", "Asitler, Bazlar ve Tuzlar", "Kimya Her Yerde"],
            "TYT Biyoloji": ["Canlıların Ortak Özellikleri ve Temel Bileşenler", "Hücre ve Organeller", "Hücre Zarından Madde Geçişleri", "Canlıların Sınıflandırılması", "Mitoz ve Mayoz Bölünme", "Kalıtım", "Ekosistem Ekolojisi"],
            "TYT Tarih": ["Tarih ve Zaman", "İlk ve Orta Çağda Türk Dünyası", "İslam Tarihi ve Türk-İslam Devletleri", "Türkiye Tarihi", "Osmanlı Kuruluş, Yükselme, Duraklama, Gerileme ve Dağılma", "20. Yüzyıl Başlarında Osmanlı ve Kurtuluş Savaşı", "Atatürk İlke ve İnkılapları"],
            "TYT Coğrafya": ["Doğa ve İnsan", "Dünya'nın Şekli ve Hareketleri", "Coğrafi Konum ve Harita Bilgisi", "İklim Bilgisi", "İç ve Dış Kuvvetler", "Nüfus ve Yerleşme", "Bölgeler ve Ulaşım", "Doğal Afetler"],
            "TYT Felsefe": ["Felsefeye Giriş", "Bilgi, Varlık, Ahlak, Sanat, Din, Siyaset ve Bilim Felsefesi", "Felsefe Tarihi Dönemleri"],
            "TYT Din Kültürü": ["Bilgi ve İnanç", "İslam ve İbadet", "Ahlak ve Değerler", "Allah-İnsan İlişkisi", "Hz. Muhammed (S.A.V)", "Vahiy, Akıl ve İnançla İlgili Meseleler"]
          }
        },
        AYT: {
          title: "AYT (Alan Yeterlilik Testi)",
          tracks: {
            SAY: ["AYT Matematik", "AYT Geometri", "AYT Fizik", "AYT Kimya", "AYT Biyoloji"],
            EA: ["AYT Matematik", "AYT Geometri", "AYT Edebiyat", "AYT Tarih-1", "AYT Coğrafya-1"],
            SOZ: ["AYT Edebiyat", "AYT Tarih-1", "AYT Coğrafya-1", "AYT Tarih-2", "AYT Coğrafya-2", "AYT Felsefe Grubu", "AYT Din Kültürü"]
          },
          subjects: {
            "AYT Matematik": ["Polinomlar", "İkinci Dereceden Denklemler ve Karmaşık Sayılar", "Parabol", "Eşitsizlikler", "Fonksiyon Uygulamaları", "Trigonometri", "Logaritma", "Diziler", "Limit ve Süreklilik", "Türev", "İntegral", "Permütasyon, Kombinasyon, Binom ve Olasılık"],
            "AYT Geometri": ["Üçgenler ve Çokgenler", "Çemberde Açı ve Uzunluk", "Dairede Alan", "Nokta ve Doğru Analitiği", "Dönüşüm Geometrisi", "Çemberin Analitik İncelenmesi", "Katı Cisimler (Silindir, Koni, Küre)"],
            "AYT Fizik": ["Vektörler, Bağıl Hareket ve Newton Yasaları", "Atışlar, İş-Enerji ve İtme-Momentum", "Tork, Denge ve Basit Makineler", "Elektrik Alan, Potansiyel ve Sığa", "Manyetizma, İndüksiyon ve Alternatif Akım", "Çembersel Hareket ve Kepler Yasaları", "Basit Harmonik Hareket", "Dalga Mekaniği", "Atom Fiziğine Giriş ve Radyoaktivite", "Modern Fizik ve Teknolojide Uygulamaları"],
            "AYT Kimya": ["Modern Atom Teorisi", "Gazlar", "Sıvı Çözeltiler", "Kimyasal Tepkimelerde Enerji", "Kimyasal Tepkimelerde Hız", "Kimyasal Denge, Asit-Baz Dengesi ve Çözünürlük (Kçç)", "Kimya ve Elektrik (Elektrokimya)", "Karbon Kimyasına Giriş", "Organik Bileşikler", "Enerji Kaynakları ve Bilimsel Gelişmeler"],
            "AYT Biyoloji": ["İnsan Fizyolojisi (Sinir, Endokrin, Duyu, Destek, Sindirim, Dolaşım, Solunum, Üriner, Üreme)", "Komünite ve Popülasyon Ekolojisi", "Genden Proteine (Nükleik Asitler, Protein Sentezi)", "Canlılarda Enerji Dönüşümleri (Fotosentez, Kemosentez, Hücresel Solunum)", "Bitki Biyolojisi", "Canlılar ve Çevre"],
            "AYT Edebiyat": ["Anlam Bilgisi ve Şiir Bilgisi", "Söz Sanatları ve Edebi Akımlar", "İslamiyet Öncesi ve Geçiş Dönemi Türk Edebiyatı", "Halk Edebiyatı", "Divan Edebiyatı", "Tanzimat Edebiyatı", "Servetifünun ve Fecriati", "Milli Edebiyat", "Cumhuriyet Dönemi Şiir, Roman, Hikâye ve Tiyatro"],
            "AYT Tarih-1": ["Tarih Bilimi ve İlk Çağ Uygarlıkları", "İlk ve Orta Çağda Türk Dünyası", "İslam Tarihi ve Türk-İslam Devletleri", "Osmanlı Siyasi Tarihi, Kültür ve Medeniyeti", "Milli Mücadele Dönemi", "Atatürk İlke ve İnkılapları"],
            "AYT Coğrafya-1": ["Biyoçeşitlilik ve Ekosistem", "Nüfus Politikaları ve Şehirlerin Fonksiyonları", "Türkiye'de Ekonomi ve Kalkınma Projeleri", "Küresel Ticaret, Turizm ve Uluslararası Örgütler", "Çevre Sorunları"],
            "AYT Tarih-2": ["Çağdaş Türk ve Dünya Tarihi", "İki Savaş Arası Dönem ve II. Dünya Savaşı", "Soğuk Savaş ve Yumuşama Dönemi", "Küreselleşen Dünya", "Osmanlı ve Türk İnkılap Tarihi Detayları"],
            "AYT Coğrafya-2": ["Ülkeler Coğrafyası", "Doğal Kaynaklar ve Küresel Ekonomi", "Türkiye'nin Jeopolitik Konumu", "Kültür Bölgeleri ve Çevre Politikaları"],
            "AYT Felsefe Grubu": ["Felsefe Tarihi ve Temel Problemler", "Psikoloji (Temel Süreçler, Öğrenme, Ruh Sağlığı)", "Sosyoloji (Toplum, Kültür, Toplumsal Kurumlar)", "Mantık (Klasik Mantık, Sembolik Mantık)"],
            "AYT Din Kültürü": ["İslam Düşüncesinde Yorumlar", "Yaşayan Dinler", "Kur'an'da Kavramlar", "İslam ve Bilim-Estetik", "Güncel Dini Meseleler"]
          }
        }
      }
    }
  };

  // Deneme Sınavı Ders Soru Sayıları ve Net Kuralları
  const EXAM_TEMPLATES = {
    LGS: {
      penalty: 3, // 3 yanlış 1 doğru
      subjects: [
        { name: "Türkçe", max: 20 },
        { name: "Matematik", max: 20 },
        { name: "Fen Bilimleri", max: 20 },
        { name: "T.C. İnkılap Tarihi", max: 10 },
        { name: "Din Kültürü", max: 10 },
        { name: "İngilizce", max: 10 }
      ]
    },
    TYT: {
      penalty: 4, // 4 yanlış 1 doğru
      subjects: [
        { name: "Türkçe", max: 40 },
        { name: "Sosyal Bilimler", max: 20 },
        { name: "Temel Matematik", max: 40 },
        { name: "Fen Bilimleri", max: 20 }
      ]
    },
    AYT_SAY: {
      penalty: 4,
      subjects: [
        { name: "Matematik", max: 40 },
        { name: "Fizik", max: 14 },
        { name: "Kimya", max: 13 },
        { name: "Biyoloji", max: 13 }
      ]
    },
    AYT_EA: {
      penalty: 4,
      subjects: [
        { name: "Matematik", max: 40 },
        { name: "Edebiyat", max: 24 },
        { name: "Tarih-1", max: 10 },
        { name: "Coğrafya-1", max: 6 }
      ]
    },
    AYT_SOZ: {
      penalty: 4,
      subjects: [
        { name: "Edebiyat", max: 24 },
        { name: "Tarih-1", max: 10 },
        { name: "Coğrafya-1", max: 6 },
        { name: "Tarih-2", max: 11 },
        { name: "Coğrafya-2", max: 11 },
        { name: "Felsefe Grubu", max: 12 },
        { name: "Din Kültürü", max: 6 }
      ]
    }
  };

  function getGradeLabel(grade, track) {
    const g = Number(grade) || 8;
    if (g === 8) return "8. Sınıf (LGS)";
    if (g === 12) {
      const tr = track === "SAY" ? "Sayısal" : track === "EA" ? "Eşit Ağırlık" : track === "SOZ" ? "Sözel" : "TYT + AYT";
      return `12. Sınıf (${tr})`;
    }
    return `${g}. Sınıf`;
  }

  // Öğrenciye özel tüm ders/konuları döndürür (Sınıfı + Alanı + Çapraz Telafi Sınıfları + Öğretmen Manuel Eklemeleri)
  function getStudentCurriculum(grade, track = "SAY", customRows = [], crossGrades = []) {
    const g = Number(grade) || 8;
    const result = {}; // { examType: { title, subjects: { subj: [topics] } } }

    const appendGrade = (targetGrade, isCross = false) => {
      const node = DATA[targetGrade];
      if (!node) return;
      Object.entries(node.sections).forEach(([secKey, secVal]) => {
        const key = isCross ? `${targetGrade}. Sınıf (${secKey})` : secKey;
        const title = isCross ? `Telafi: ${node.label} - ${secVal.title}` : secVal.title;
        const subjectsCopy = {};

        let allowedSubjects = Object.keys(secVal.subjects);
        if (targetGrade === 12 && secKey === "AYT" && secVal.tracks && track && secVal.tracks[track]) {
          allowedSubjects = secVal.tracks[track];
        }
        allowedSubjects.forEach((s) => {
          subjectsCopy[s] = [...(secVal.subjects[s] || [])];
        });
        result[key] = { title, grade: targetGrade, examType: secKey, subjects: subjectsCopy };
      });
    };

    appendGrade(g, false);
    if (Array.isArray(crossGrades)) {
      crossGrades.forEach((cg) => {
        if (Number(cg) && Number(cg) !== g) appendGrade(Number(cg), true);
      });
    }

    // Öğretmenin manuel eklediği konuları dahil et
    if (Array.isArray(customRows)) {
      customRows.forEach((row) => {
        const matchesMain = Number(row.grade) === g;
        const matchesCross = Array.isArray(crossGrades) && crossGrades.map(Number).includes(Number(row.grade));
        if (!matchesMain && !matchesCross) return;
        if (Number(row.grade) === 12 && row.exam_type === "AYT" && row.track && track && row.track !== track) return;

        const targetKey = matchesMain ? (row.exam_type || (g === 8 ? "LGS" : g === 12 ? "TYT" : "GENEL")) : `${row.grade}. Sınıf (${row.exam_type || "GENEL"})`;
        if (!result[targetKey]) {
          result[targetKey] = { title: `${row.grade}. Sınıf - ${row.exam_type}`, grade: Number(row.grade), examType: row.exam_type || "GENEL", subjects: {} };
        }
        if (!result[targetKey].subjects[row.subject]) {
          result[targetKey].subjects[row.subject] = [];
        }
        if (!result[targetKey].subjects[row.subject].includes(row.topic)) {
          result[targetKey].subjects[row.subject].push(row.topic);
        }
      });
    }

    return result;
  }

  function getExamTemplate(examType, track = "SAY") {
    if (examType === "LGS") return EXAM_TEMPLATES.LGS;
    if (examType === "TYT") return EXAM_TEMPLATES.TYT;
    if (examType === "AYT") return EXAM_TEMPLATES["AYT_" + (track || "SAY")] || EXAM_TEMPLATES.AYT_SAY;
    return EXAM_TEMPLATES.TYT;
  }

  function calculateNet(d, y, penalty = 4) {
    const net = (Number(d) || 0) - (Number(y) || 0) / penalty;
    return Math.round(net * 100) / 100;
  }

  return {
    DATA,
    EXAM_TEMPLATES,
    getGradeLabel,
    getStudentCurriculum,
    getExamTemplate,
    calculateNet
  };
})();
