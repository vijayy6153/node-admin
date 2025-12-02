require('dotenv').config();
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const mysql = require("mysql2");
const cors = require("cors");
const bodyParser = require('body-parser');

const app = express();
app.use(express.json());
app.use(cors());
app.use(bodyParser.urlencoded({ extended: true }));

// EJS setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// JWT secret
const JWT_SECRET = process.env.JWT_SECRET || "MY_SECRET_TOKEN";

// MySQL connection
const db = mysql.createConnection({
    host: process.env.DB_HOST || "127.0.0.1",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "your_database_name",
    port: process.env.DB_PORT ? parseInt(process.env.DB_PORT) : 3306
});

db.connect((err) => {
    if (err) {
        console.error("MySQL connection error:", err);
        process.exit(1);
    }
    console.log("MySQL Connected 👍");
});

// Multer setup for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/homepage');
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + '_' + file.originalname);
    }
});
const upload = multer({ storage });

// ----------------------
// Routes
// ----------------------

// Login page
app.get("/admin/login", (req, res) => {
    res.render("login"); // login.ejs in views/
});


app.get("/admin/dashboard", (req, res) => {
    res.render("dashboard"); 
});

// Dashboard / Homepage content
app.get('/admin/home', (req, res) => {
    db.query("SELECT * FROM homepage WHERE id = 1", (err, result) => {
        if (err) throw err;

        // If row exists, use it; else create empty object
        const data = result.length ? result[0] : {
            title: "",
            slideimage1: "",
            slideimage2: "",
            slideimage3: "",
            video_url: "",
            some_orion_title: "",
            logo1: "",
            logo1_text: "",
            logo2: "",
            logo2_text: "",
            logo3: "",
            logo3_text: ""
        };

        res.render("home", { data }); // ⚠ Make sure to send `data`
    });
});

// Create homepage entry
app.post('/admin/home/save', upload.fields([
    { name: 'slideimage1', maxCount: 1 },
    { name: 'slideimage2', maxCount: 1 },
    { name: 'slideimage3', maxCount: 1 },
    { name: 'logo1', maxCount: 1 },
    { name: 'logo2', maxCount: 1 },
    { name: 'logo3', maxCount: 1 }
]), (req, res) => {

    const { title,
        video_url,
        some_orion_title,
        logo1_text, logo2_text, logo3_text } = req.body;

    const slideimage1 = req.files['slideimage1'] ? req.files['slideimage1'][0].filename : null;
    const slideimage2 = req.files['slideimage2'] ? req.files['slideimage2'][0].filename : null;
    const slideimage3 = req.files['slideimage3'] ? req.files['slideimage3'][0].filename : null;

    const logo1 = req.files['logo1'] ? req.files['logo1'][0].filename : null;
    const logo2 = req.files['logo2'] ? req.files['logo2'][0].filename : null;
    const logo3 = req.files['logo3'] ? req.files['logo3'][0].filename : null;

    // Check if row with ID = 1 exists
    db.query("SELECT * FROM homepage WHERE id = 1", (err, result) => {
        if (err) throw err;

        if (result.length > 0) {
            // UPDATE MODE
            let old = result[0];

            db.query(
                `UPDATE homepage SET 
                    title=?,
                    slideimage1=?, slideimage2=?, slideimage3=?,
                    video_url=?,
                    some_orion_title=?,
                    logo1=?, logo1_text=?,
                    logo2=?, logo2_text=?,
                    logo3=?, logo3_text=?
                 WHERE id = 1`,
                [
                    title,
                    slideimage1 || old.slideimage1,
                    slideimage2 || old.slideimage2,
                    slideimage3 || old.slideimage3,
                    video_url,
                    some_orion_title,
                    logo1 || old.logo1, logo1_text,
                    logo2 || old.logo2, logo2_text,
                    logo3 || old.logo3, logo3_text
                ],
                err2 => {
                    if (err2) throw err2;
                    res.redirect("/admin/home");
                }
            );

        } else {
            // INSERT MODE
            db.query(
                `INSERT INTO homepage 
                (id, title, slideimage1, slideimage2, slideimage3, video_url, some_orion_title, logo1, logo1_text, logo2, logo2_text, logo3, logo3_text)
                VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    title,
                    slideimage1, slideimage2, slideimage3,
                    video_url,
                    some_orion_title,
                    logo1, logo1_text,
                    logo2, logo2_text,
                    logo3, logo3_text
                ],
                err2 => {
                    if (err2) throw err2;
                    res.redirect("/admin/home");
                }
            );
        }
        });
});

// ---------------------------
// API for React Frontend
// ---------------------------
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/api/homepage', (req, res) => {
    db.query("SELECT * FROM homepage WHERE id = 1", (err, result) => {
        if (err) return res.status(500).json({ status: 500, message: "DB error", error: err });

        if (result.length > 0) {
            const data = result[0];
            res.json({ status: 200, data });
        } else {
            res.json({ status: 200, data: null }); // no record yet
        }
    });
});

app.get('/api/productspage', (req, res) => {
    db.query("SELECT * FROM productspage WHERE id = 1", (err, result) => {
        if (err) return res.status(500).json({ status: 500, message: "DB error", error: err });

        if (result.length > 0) {
            const data = result[0];
            res.json({ status: 200, data });
        } else {
            res.json({ status: 200, data: null }); // no record yet
        }
    });
});

app.get('/api/privacypolicypage', (req, res) => {
    db.query("SELECT * FROM privacypolicy WHERE id = 1", (err, result) => {
        if (err) return res.status(500).json({ status: 500, message: "DB error", error: err });

        if (result.length > 0) {
            const data = result[0];
            res.json({ status: 200, data });
        } else {
            res.json({ status: 200, data: null }); // no record yet
        }
    });
});

app.get('/api/terms', (req, res) => {
    db.query("SELECT * FROM terms WHERE id = 1", (err, result) => {
        if (err) return res.status(500).json({ status: 500, message: "DB error", error: err });

        if (result.length > 0) {
            const data = result[0];
            res.json({ status: 200, data });
        } else {
            res.json({ status: 200, data: null }); // no record yet
        }
    });
});

app.get('/api/usecases', (req, res) => {
    db.query("SELECT * FROM usecases WHERE id = 1", (err, result) => {
        if (err) return res.status(500).json({ status: 500, message: "DB error", error: err });

        if (result.length > 0) {
            const data = result[0];
            res.json({ status: 200, data });
        } else {
            res.json({ status: 200, data: null }); // no record yet
        }
    });
});


app.get("/api/pricing", async (req, res) => {
  // Get all pricing records
  db.query("SELECT * FROM pricing", (err, pricingResult) => {
    if (err) return res.status(500).json({ status: 500, message: "DB error", error: err });

    if (pricingResult.length === 0) {
      return res.json({ status: 200, data: [] }); // no pricing records
    }

    // Get all features for all pricing records
    db.query("SELECT * FROM pricing_features", (err, featuresResult) => {
      if (err) return res.status(500).json({ status: 500, message: "DB error", error: err });

      // Map features to their corresponding pricing
      const pricingData = pricingResult.map(pricing => {
        const features = featuresResult.filter(f => f.pricing_id === pricing.id);
        return { ...pricing, features };
      });

      res.json({ status: 200, data: pricingData });
    });
  });
});


// server.js or routes/contact.js
app.post("/api/contact", async (req, res) => {
  const {
    firstName,
    lastName,
    role,
    interest,
    pricing,
    zipCode,
    businessName,
    website,
    email,
    cellphone,
    landline,
    preferredContactMethod,
    message
  } = req.body;

  // Validate required fields (optional)
//   if (!firstName || !lastName || !email || !preferredContactMethod || !message) {
//     return res.status(400).json({ status: 400, message: "Required fields missing" });
//   }

  try {
    const query = `
      INSERT INTO contact (
        firstName, lastName, role, interest, pricing, zipCode,
        businessName, website, email, cellphone, landline, preferredContactMethod, message
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      firstName, lastName, role, interest, pricing, zipCode,
      businessName, website, email, cellphone, landline, preferredContactMethod, message
    ];

    db.query(query, values, (err, result) => {
      if (err) return res.status(500).json({ status: 500, message: "DB error", error: err });
      res.json({ status: 200, message: "Contact form submitted successfully" });
    });
  } catch (error) {
    res.status(500).json({ status: 500, message: "Server error", error });
  }
});





/************************************************************************************ */

// Delete entry
app.get('/admin/home/delete/:id', (req, res) => {
    const id = req.params.id;
    db.query('SELECT * FROM homepage WHERE id=?', [id], (err, result) => {
        if(err) throw err;
        if(result.length > 0){
            const item = result[0];
            const images = JSON.parse(item.images);
            images.forEach(img => fs.unlinkSync(path.join(__dirname, 'uploads/images', img)));
            if(item.logo) fs.unlinkSync(path.join(__dirname, 'uploads/logo', item.logo));
        }
        db.query('DELETE FROM homepage WHERE id=?', [id], (err2) => {
            if(err2) throw err2;
            res.redirect('/admin/home');
        });
    });
});


app.get('/admin/products', (req, res) => {
    db.query("SELECT * FROM productspage WHERE id = 1", (err, result) => {
        if (err) throw err;

        // If row exists, use it; else create empty object
        const data = result.length ? result[0] : {
            centralized_title: "", sub_title1: "", sub_text1: "", image1: "",content1: "",
                    sub_title2: "", sub_text2: "", image2: "", content2: "", bottom_text: "",
                    wireless_title: "",wireless_title1: "",wireless_text1: "",wireless_image: "",wireless_content: "",wireless_righttext: ""
        };

        res.render("products", { data }); // ⚠ Make sure to send `data`
    });
});

// Create productspage entry
app.post('/admin/products/save', upload.fields([
    { name: 'image1', maxCount: 1 },
    { name: 'image2', maxCount: 1 },
    { name: 'wireless_image', maxCount: 1 },
]), (req, res) => {

    const { centralized_title,
        sub_title1,
        sub_text1,
        content1, sub_title2, sub_text2,content2, bottom_text, wireless_title, wireless_title1, wireless_text1, wireless_content, wireless_righttext
     } = req.body;

    const image1 = req.files['image1'] ? req.files['image1'][0].filename : null;
    const image2 = req.files['image2'] ? req.files['image2'][0].filename : null;
    const wireless_image = req.files['wireless_image'] ? req.files['wireless_image'][0].filename : null;

    // Check if row with ID = 1 exists
    db.query("SELECT * FROM productspage WHERE id = 1", (err, result) => {
        if (err) throw err;

        if (result.length > 0) {
            // UPDATE MODE
            let old = result[0];

            db.query(
                `UPDATE productspage SET 
                    centralized_title=?, sub_title1=?, sub_text1=?, image1=?,content1=?,
                    sub_title2=?, sub_text2=?, image2=?, content2=?, bottom_text=?,
                    wireless_title=?,wireless_title1=?,wireless_text1=?,wireless_image=?,wireless_content=?,wireless_righttext=?
                 WHERE id = 1`,
                [
                    centralized_title, sub_title1, sub_text1, image1 || old.image1, content1,
                    sub_title2, sub_text2, image2 || old.image2, content2, bottom_text,
                    wireless_title, wireless_title1, wireless_text1, wireless_image || old.wireless_image, wireless_content, wireless_righttext
                ],
                err2 => {
                    if (err2) throw err2;
                    res.redirect("/admin/products");
                }
            );

        } else {
            // INSERT MODE
            db.query(
                `INSERT INTO productspage 
                (id, centralized_title, sub_title1, sub_text1, image1, content1, sub_title2, sub_text2, image2, content2, bottom_text, wireless_title, wireless_title1,wireless_text1,wireless_image,wireless_content,wireless_righttext)
                VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    centralized_title, sub_title1, sub_text1, image1, content1,
                    sub_title2, sub_text2, image2, content2, bottom_text,
                    wireless_title, wireless_title1, wireless_text1, wireless_image, wireless_content, wireless_righttext
                ],
                err2 => {
                    if (err2) throw err2;
                    res.redirect("/admin/products");
                }
            );
        }
        });
});


// Dashboard / privacypolicy content
app.get('/admin/privacy-policy', (req, res) => {
    db.query("SELECT * FROM privacypolicy WHERE id = 1", (err, result) => {
        if (err) throw err;
        // If row exists, use it; else create empty object
        const data = result.length ? result[0] : {
            content: ""
        };
        res.render("privacy-policy", { data }); // ⚠ Make sure to send `data`
    });
});

// Create privacypolicy entry
app.post('/admin/privacy-policy/save', (req, res) => {
    const { content } = req.body;

    db.query("SELECT * FROM privacypolicy LIMIT 1", (err, result) => {
        if (err) throw err;

        if (result.length > 0) {
            db.query(
                "UPDATE privacypolicy SET content=? WHERE id=1",
                [content, result[0].id],
                err2 => {
                    if (err2) throw err2;
                    res.redirect("/admin/privacy-policy");
                }
            );
        } else {
            db.query(
                "INSERT INTO privacypolicy (content) VALUES (?)",
                [content],
                err2 => {
                    if (err2) throw err2;
                    res.redirect("/admin/privacy-policy");
                }
            );
        }
    });
});

app.get("/admin/contact", (req, res) => {
  const query = "SELECT * FROM contact ORDER BY id DESC";

  db.query(query, (err, results) => {
    if (err) {
      console.error("DB ERROR:", err);
      return res.status(500).send("Database error");
    }

    res.render("contact", { contacts: results });
  });
});

// Dashboard / terms content
app.get('/admin/terms', (req, res) => {
    db.query("SELECT * FROM terms WHERE id = 1", (err, result) => {
        if (err) throw err;
        // If row exists, use it; else create empty object
        const data = result.length ? result[0] : {
            content: ""
        };
        res.render("terms", { data }); // ⚠ Make sure to send `data`
    });
});

// Create terms entry
app.post('/admin/terms/save', (req, res) => {
    const { content } = req.body;

    db.query("SELECT * FROM terms LIMIT 1", (err, result) => {
        if (err) throw err;

        if (result.length > 0) {
            db.query(
                "UPDATE terms SET content=? WHERE id=1",
                [content, result[0].id],
                err2 => {
                    if (err2) throw err2;
                    res.redirect("/admin/terms");
                }
            );
        } else {
            db.query(
                "INSERT INTO terms (content) VALUES (?)",
                [content],
                err2 => {
                    if (err2) throw err2;
                    res.redirect("/admin/terms");
                }
            );
        }
    });
});


// Dashboard / terms content
app.get('/admin/use-cases', (req, res) => {
    db.query("SELECT * FROM usecases WHERE id = 1", (err, result) => {
        if (err) throw err;
        // If row exists, use it; else create empty object
        const data = result.length ? result[0] : {
            content: ""
        };
        res.render("use-cases", { data }); // ⚠ Make sure to send `data`
    });
});

// Create usecases entry
app.post('/admin/use-cases/save', upload.fields([
    { name: 'image1', maxCount: 1 },
    { name: 'image2', maxCount: 1 },
    { name: 'image3', maxCount: 1 },
    { name: 'image4', maxCount: 1 }
]), (req, res) => {

    const { title1, content1, title2, content2, title3, content3, title4, content4 } = req.body;

    const image1 = req.files['image1'] ? req.files['image1'][0].filename : null;
    const image2 = req.files['image2'] ? req.files['image2'][0].filename : null;
    const image3 = req.files['image3'] ? req.files['image3'][0].filename : null;
    const image4 = req.files['image4'] ? req.files['image4'][0].filename : null;

    db.query("SELECT * FROM usecases WHERE id = 1", (err, result) => {
        if (err) throw err;

        if (result.length > 0) {
            let old = result[0];

            db.query(
                `UPDATE usecases SET 
                    title1=?, content1=?, image1=?,
                    title2=?, content2=?, image2=?,
                    title3=?, content3=?, image3=?,
                    title4=?, content4=?, image4=?
                 WHERE id = 1`,
                [
                    title1, content1, image1 || old.image1,
                    title2, content2, image2 || old.image2,
                    title3, content3, image3 || old.image3,
                    title4, content4, image4 || old.image4
                ],
                err2 => {
                    if (err2) throw err2;
                    res.redirect("/admin/use-cases");
                }
            );

        } else {
            db.query(
                `INSERT INTO usecases 
                (id, title1, content1, image1, 
                 title2, content2, image2, 
                 title3, content3, image3, 
                 title4, content4, image4)
                VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    title1, content1, image1,
                    title2, content2, image2,
                    title3, content3, image3,
                    title4, content4, image4
                ],
                err2 => {
                    if (err2) throw err2;
                    res.redirect("/admin/use-cases");
                }
            );
        }
    });
});


app.get('/admin/pricing', (req, res) => {
    db.query("SELECT * FROM pricing ORDER BY id ASC", (err, products) => {
        if (err) throw err;

        db.query("SELECT * FROM pricing_features ORDER BY pricing_id, category", (err2, features) => {
            if (err2) throw err2;

            // Map features by product ID and category
            const featuresByProduct = {};

            features.forEach(f => {
                if (!featuresByProduct[f.pricing_id]) {
                    featuresByProduct[f.pricing_id] = {
                        includes: [],
                        annual: [],
                        radios: [],
                        protocols: [],
                        power: []
                    };
                }
                featuresByProduct[f.pricing_id][f.category].push({
                    icon: f.icon,
                    text: f.text,
                    id: f.id // feature id in DB, useful for updates
                });
            });

            // Combine products + features
            const combinedData = products.map(p => ({
                ...p,
                features: featuresByProduct[p.id] || {
                    includes: [],
                    annual: [],
                    radios: [],
                    protocols: [],
                    power: []
                }
            }));

            res.render('pricing', { products: combinedData });
        });
    });
});



app.post('/admin/pricing/save', upload.fields([
    { name: 'img1', maxCount: 1 },
    { name: 'img2', maxCount: 1 },
    { name: 'img3', maxCount: 1 },
    { name: 'img4', maxCount: 1 }
]), (req, res) => {

    const productsCount = 4; // fixed 4 products

    for(let idx=1; idx <= productsCount; idx++) {
        const id = req.body[`id${idx}`];
        const name = req.body[`name${idx}`];
        const price = req.body[`price${idx}`];
        const img = req.files[`img${idx}`] ? req.files[`img${idx}`][0].filename : req.body[`old_img${idx}`];

        // Update product info
        db.query("UPDATE pricing SET name=?, price=?, img=? WHERE id=?", [name, price, img, id], (err) => {
            if(err) throw err;
        });

        // Categories to handle
        const categories = ['includes', 'annual', 'radios', 'protocols', 'power'];

        categories.forEach(category => {
            // feature inputs: feature_id_category_idx_i, feature_icon_category_idx_i, feature_text_category_idx_i
            let i = 0;
            while(true) {
                const featureId = req.body[`feature_id_${category}_${idx}_${i}`];
                const icon = req.body[`feature_icon_${category}_${idx}_${i}`];
                const text = req.body[`feature_text_${category}_${idx}_${i}`];

                if(icon === undefined && text === undefined) break; // no more rows

                if(featureId) {
                    // update feature
                    db.query("UPDATE pricing_features SET icon=?, text=? WHERE id=?", [icon, text, featureId], (err) => {
                        if(err) throw err;
                    });
                } else if(icon || text) {
                    // insert new feature
                    db.query("INSERT INTO pricing_features (pricing_id, category, icon, text) VALUES (?, ?, ?, ?)", [id, category, icon, text], (err) => {
                        if(err) throw err;
                    });
                }

                i++;
            }
        });
    }

    res.redirect('/admin/pricing');
});

// Admin login API
app.post("/admin/login", (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ status: 400, message: "Email and password required" });

    db.query("SELECT * FROM admins WHERE email = ? LIMIT 1", [email], (err, rows) => {
        if(err) return res.status(500).json({ status: 500, message: "DB error", error: err });
        if(rows.length === 0) return res.status(400).json({ status: 400, message: "Invalid email or password" });

        const admin = rows[0];
        if(!bcrypt.compareSync(password, admin.password)){
            return res.status(400).json({ status: 400, message: "Invalid email or password" });
        }

        const token = jwt.sign({ id: admin.id, email: admin.email }, JWT_SECRET, { expiresIn: "7d" });
        return res.json({ status: 200, message: "Login successful", token });
    });
});

// Middleware to verify JWT token
function verifyAdmin(req, res, next){
    const header = req.headers.authorization || "";
    const token = header.replace("Bearer ", "").trim();
    if(!token) return res.status(401).json({ status: 401, message: "Token required" });
    try{
        const decoded = jwt.verify(token, JWT_SECRET);
        req.admin = decoded;
        next();
    } catch(err){
        return res.status(401).json({ status: 401, message: "Invalid or expired token" });
    }
}

// Health check
app.get("/", (req, res) => res.send("Admin API Running"));

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log("Server running on port", PORT));


