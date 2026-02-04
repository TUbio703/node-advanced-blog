// index.js
const express = require("express")
const app = express()
app.use(express.urlencoded({ extended: true }))
const mongoose = require("mongoose")

const session = require("express-session")

app.set("view engine", "ejs")
app.use("/public",express.static("public"))
//session
app.use(session({
    secret:"secretKey",
    resave:false,
    saveUninitialized:false,
    cookie:{
        maxAge:3600000
    }
}))


mongoose.connect("mongodb+srv://sokuratesu64_db_user:06Agiat04@cluster0.zdxahkm.mongodb.net/blogUserDatabase?appName=Cluster0")
    .then(() => {
        console.log("Success: Connected to MongoDB")
    })
    .catch((error) => {
        console.error("Failure: Unconnected to MongoDB")
    })

// Defining Schema and Model
const Schema = mongoose.Schema

const BlogSchema = new Schema({
    title: String,
    summary: String,
    image: String,
    textBody: String,
})

const UserSchema = new Schema({
    name:{ type:String,
        required:true,
    },
    email: {type:String,
        required:true,
        unique:true},
    password: {type:String,
        required:true
    },
})

const BlogModel = mongoose.model("Blog", BlogSchema)
const UserModel = mongoose.model("User", UserSchema)

// ブログ関係

// create a blog
app.get("/blog/create", (req, res) => {
    if(req.session.userId){
    res.render("blogCreate")
    }else{
       res.redirect("/user/login")
    }   
})

app.post("/blog/create", (req, res) => {
  
    BlogModel.create(req.body)
        .then(() => {
            res.redirect("/"

            )

        })
        .catch((error) => {
            console.log("ブログデータの投稿が失敗しました")
        })
})

// Read All blogs
app.get("/", async (req, res) => {
    const allBlogs = await BlogModel.find()
    
    res.render("index", { allBlogs:allBlogs,
        session:req.session.userId
     })
})

// Read Single blog
app.get("/blog/:id", async (req, res) => {
    try {
        const singleBlog = await BlogModel.findById(req.params.id)
        if (!singleBlog) return res.render("error", { message: "記事が見つかりません" })
        res.render("blogRead", {
            singleBlog: singleBlog,
            session: req.session.userId
        })
    } catch (error) {
        res.render("error", { message: "無効なIDです" })
    }
})

// Update blog
app.get("/blog/update/:id", async (req, res) => {
    try {
        const singleBlog = await BlogModel.findById(req.params.id)
        if (!singleBlog) return res.render("error", { message: "記事が見つかりません" })
        res.render("blogUpdate", { singleBlog })
    } catch (error) {
        res.render("error", { message: "無効なIDです" })
    }
})

// Update post
app.post("/blog/update/:id", (req, res) => {
    BlogModel.updateOne({ _id: req.params.id }, req.body)
        .then(() => {
            res.redirect("/")
        })
        .catch((error) => {
            res.render("error", { message: "/blog/updateのエラー" })
        })
})

// Delete blog
app.get("/blog/delete/:id", async (req, res) => {
    try {
        const singleBlog = await BlogModel.findById(req.params.id)
        if (!singleBlog) return res.render("error", { message: "記事が見つかりません" })
        res.render("blogDelete", { singleBlog })
    } catch (error) {
        res.render("error", { message: "無効なIDです" })
    }
})

app.post("/blog/delete/:id", (req, res) => {
    BlogModel.deleteOne({ _id: req.params.id })
        .then(() => {
            res.redirect("/")
        })
        .catch((error) => {
            res.render("error", { message: "/blog/deleteのエラー" })
        })
})

// create user
app.get("/user/create", (req, res) => {
    res.render("useCreate")
})

app.post("/user/create", (req, res) => {
    UserModel.create(req.body)
        .then(() => {
            res.redirect("/user/login")
        })
        .catch((error) => {
            res.render("error", { message: "/user/createのエラー" })
        })
})
//login
app.get("/user/login", (req, res) => {
    res.render("login")
})
//login post
app.post("/user/login", (req, res) => {
    UserModel.findOne({ email: req.body.email })
        .then((savedData) => {
            if (savedData) {
                if (req.body.password === savedData.password) {
                    req.session.userId=savedData._id.toString()
                    console.log("ログイン成功")
                  res.redirect("/")
                } else {
                   res.render("error",{message:"/user/loginのエラー"})
                }
            } else {
               res.render("error",{message:"/user/loginのエラー"})
            }
        })
        .catch((error) => {
            res.render("error",{message:"/user/loginのエラー"}) 
        })
})

// Migration route (Temporary)
app.get("/migrate-summaries", async (req, res) => {
    try {
        const blogs = await BlogModel.find()
        const updates = blogs.map(blog => {
            // Summary is first 30 chars of textBody
            const newSummary = blog.textBody ? blog.textBody.substring(0, 30) + "..." : ""
            return BlogModel.updateOne({ _id: blog._id }, { summary: newSummary })
        })
        await Promise.all(updates)
        res.send("Migration successful! Existing summaries have been updated.")
    } catch (error) {
        res.status(500).send("Migration failed: " + error.message)
    }
})
const port =process.env.PORT || 3000


app.listen(port, () => {
    console.log("Server is running on port 3000")
})
