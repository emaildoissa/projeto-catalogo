package main

import (
	"database/sql"
	"encoding/csv"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"strconv"
	"strings"

	"github.com/gin-gonic/gin"
	_ "github.com/lib/pq"
	"github.com/rs/cors"
)

// --- ESTRUTURAS ---
type Distributor struct {
	ID      int    `json:"id"`
	Name    string `json:"name"`
	LogoURL string `json:"logo_url"`
}

type User struct {
	ID          int    `json:"id"`
	Username    string `json:"username"`
	Password    string `json:"password"`
	Name        string `json:"name"`
	CNPJ        string `json:"cnpj"`
	Address     string `json:"address"`
	Phone       string `json:"phone"`
	Permissions []int  `json:"permissions"`
}

type Product struct {
	ID            int     `json:"id"`
	DistributorID int     `json:"distributor_id"`
	SKU           string  `json:"sku"`
	Name          string  `json:"name"`
	Price         float64 `json:"price"`
	MinQty        int     `json:"min_qty"`
	ImageURL      string  `json:"image_url"`
}

var db *sql.DB

func main() {
	var err error
	connStr := fmt.Sprintf("host=%s port=%s user=%s password=%s dbname=%s sslmode=disable",
		os.Getenv("DB_HOST"), os.Getenv("DB_PORT"), os.Getenv("DB_USER"),
		os.Getenv("DB_PASSWORD"), os.Getenv("DB_NAME"))

	db, err = sql.Open("postgres", connStr)
	if err != nil { log.Fatal(err) }
	defer db.Close()

	r := gin.Default()
	c := cors.New(cors.Options{
		AllowedOrigins: []string{"*"},
		AllowedMethods: []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowedHeaders: []string{"*"},
	})

	// ROTAS
	r.POST("/login", login)
	
	// Distribuidores
	r.GET("/distributors", getDistributors)
	r.POST("/distributors", createDistributor)
	
	// Produtos
	r.GET("/products", getProducts)
	r.POST("/products", createProduct)
	r.PUT("/products/:id", updateProduct) // <--- ESTA ROTA PRECISAVA DA FUNÇÃO
	r.DELETE("/products/:id", deleteProduct)
	r.POST("/products/upload", uploadProducts)

	// Usuários (Clientes)
	r.GET("/users", getUsers)
	r.POST("/users", createUser)
	
	// Setup
	r.POST("/setup", setupDB)

	http.ListenAndServe(":8080", c.Handler(r))
}

// --- HANDLERS ---

func login(c *gin.Context) {
	var creds struct { Username, Password string }
	if err := c.BindJSON(&creds); err != nil { return }

	var user User
	err := db.QueryRow("SELECT id, name, cnpj, address, phone FROM users WHERE username=$1 AND password=$2", creds.Username, creds.Password).Scan(&user.ID, &user.Name, &user.CNPJ, &user.Address, &user.Phone)
	if err != nil {
		c.JSON(401, gin.H{"error": "Inválido"})
		return
	}
	c.JSON(200, gin.H{"message": "OK", "user": user})
}

func getDistributors(c *gin.Context) {
	userID := c.Query("user_id")
	query := `SELECT d.id, d.name, d.logo_url FROM distributors d`
	
	// Se não for Admin (ID 1), filtra por permissão
	if userID != "1" {
		query = `SELECT d.id, d.name, d.logo_url FROM distributors d 
		         JOIN user_distributors ud ON d.id = ud.distributor_id 
		         WHERE ud.user_id = ` + userID
	}

	rows, _ := db.Query(query)
	defer rows.Close()
	var dists []Distributor
	for rows.Next() {
		var d Distributor
		rows.Scan(&d.ID, &d.Name, &d.LogoURL)
		dists = append(dists, d)
	}
	if dists == nil { dists = []Distributor{} }
	c.JSON(200, dists)
}

func createDistributor(c *gin.Context) {
	var d Distributor
	if err := c.BindJSON(&d); err != nil { return }
	db.QueryRow("INSERT INTO distributors (name, logo_url) VALUES ($1, $2) RETURNING id", d.Name, d.LogoURL).Scan(&d.ID)
	db.Exec("INSERT INTO user_distributors (user_id, distributor_id) VALUES (1, $1)", d.ID)
	c.JSON(201, d)
}

// --- USUÁRIOS ---

func getUsers(c *gin.Context) {
	// Incluindo PASSWORD no select para exibir na tabela
	rows, _ := db.Query("SELECT id, username, password, name, cnpj, address, phone FROM users ORDER BY id DESC")
	defer rows.Close()
	var users []User
	for rows.Next() {
		var u User
		rows.Scan(&u.ID, &u.Username, &u.Password, &u.Name, &u.CNPJ, &u.Address, &u.Phone)
		users = append(users, u)
	}
	if users == nil { users = []User{} }
	c.JSON(200, users)
}

func createUser(c *gin.Context) {
	var u User
	if err := c.BindJSON(&u); err != nil { return }

	err := db.QueryRow(`
		INSERT INTO users (username, password, name, cnpj, address, phone) 
		VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`, 
		u.Username, u.Password, u.Name, u.CNPJ, u.Address, u.Phone).Scan(&u.ID)
	
	if err != nil {
		c.JSON(500, gin.H{"error": "Erro ao criar usuário"})
		return
	}

	for _, distID := range u.Permissions {
		db.Exec("INSERT INTO user_distributors (user_id, distributor_id) VALUES ($1, $2)", u.ID, distID)
	}
	c.JSON(201, u)
}

// --- PRODUTOS ---

func getProducts(c *gin.Context) {
	distID := c.Query("distributor_id")
	rows, _ := db.Query("SELECT id, distributor_id, sku, name, price, min_qty, image_url FROM products WHERE distributor_id = $1 ORDER BY id DESC", distID)
	defer rows.Close()
	var products []Product
	for rows.Next() {
		var p Product
		rows.Scan(&p.ID, &p.DistributorID, &p.SKU, &p.Name, &p.Price, &p.MinQty, &p.ImageURL)
		products = append(products, p)
	}
	if products == nil { products = []Product{} }
	c.JSON(200, products)
}

func createProduct(c *gin.Context) {
	var p Product
	if err := c.BindJSON(&p); err != nil { return }
	db.QueryRow("INSERT INTO products (distributor_id, sku, name, price, min_qty, image_url) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id", p.DistributorID, p.SKU, p.Name, p.Price, p.MinQty, p.ImageURL).Scan(&p.ID)
	c.JSON(201, p)
}

// --- A FUNÇÃO QUE FALTAVA ---
func updateProduct(c *gin.Context) {
	id := c.Param("id")
	var p Product
	if err := c.BindJSON(&p); err != nil {
		c.JSON(400, gin.H{"error": "Dados inválidos"})
		return
	}
	_, err := db.Exec(`UPDATE products SET sku=$1, name=$2, price=$3, min_qty=$4, image_url=$5 WHERE id=$6`, 
		p.SKU, p.Name, p.Price, p.MinQty, p.ImageURL, id)

	if err != nil {
		c.JSON(500, gin.H{"error": "Erro ao atualizar: " + err.Error()})
		return
	}
	c.JSON(200, gin.H{"message": "Atualizado"})
}

func deleteProduct(c *gin.Context) {
	id := c.Param("id")
	db.Exec("DELETE FROM products WHERE id = $1", id)
	c.JSON(200, gin.H{"message": "Deleted"})
}

func uploadProducts(c *gin.Context) {
	distIDStr := c.PostForm("distributor_id")
	if distIDStr == "" { c.JSON(400, gin.H{"error": "ID obrigatorio"}); return }
	distID, _ := strconv.Atoi(distIDStr)

	fileHeader, _ := c.FormFile("file")
	file, _ := fileHeader.Open()
	defer file.Close()

	reader := csv.NewReader(file)
	reader.Comma = ',' 
	reader.LazyQuotes = true
	reader.Read() // Pula header

	count := 0
	for {
		record, err := reader.Read()
		if err == io.EOF { break }
		if err != nil || len(record) < 3 { continue }

		sku := strings.TrimSpace(record[0])
		name := strings.TrimSpace(record[1])
		
		priceStr := strings.TrimSpace(record[2])
		priceStr = strings.Replace(priceStr, "R$", "", -1)
		price, _ := strconv.ParseFloat(strings.TrimSpace(priceStr), 64)

		imageUrl := ""
		if len(record) >= 4 {
			imageUrl = strings.TrimSpace(record[3])
		}
		// Gera link automático da foto se não vier no CSV
		if imageUrl == "" {
			imageUrl = fmt.Sprintf("/fotos/%s.jpg", sku)
		}

		query := `INSERT INTO products (distributor_id, sku, name, price, min_qty, image_url) VALUES ($1, $2, $3, $4, 1, $5)`
		_, err = db.Exec(query, distID, sku, name, price, imageUrl)
		
		if err == nil { count++ }
	}
	c.JSON(200, gin.H{"message": fmt.Sprintf("Importados: %d", count)})
}

// --- SETUP (Com Estrela Toys inclusa) ---
func setupDB(c *gin.Context) {
	db.Exec(`DROP TABLE IF EXISTS products; DROP TABLE IF EXISTS user_distributors; DROP TABLE IF EXISTS users; DROP TABLE IF EXISTS distributors;`)

	qs := []string{
		`CREATE TABLE distributors (id SERIAL PRIMARY KEY, name TEXT, logo_url TEXT);`,
		`CREATE TABLE users (id SERIAL PRIMARY KEY, username TEXT UNIQUE, password TEXT, name TEXT, cnpj TEXT, address TEXT, phone TEXT);`,
		`CREATE TABLE user_distributors (user_id INT, distributor_id INT, PRIMARY KEY (user_id, distributor_id));`,
		`CREATE TABLE products (id SERIAL PRIMARY KEY, distributor_id INT, sku VARCHAR(50), name VARCHAR(255), price DECIMAL(10,2), min_qty INT DEFAULT 1, image_url TEXT);`,
		
		`INSERT INTO users (username, password, name, cnpj) VALUES ('admin', 'admin', 'Super Admin', '00.000.000/0001-99');`,
		`INSERT INTO users (username, password, name, cnpj, address, phone) VALUES ('cliente1', '123456', 'Loja do João', '12.345.678/0001-00', 'Rua das Flores, 123', '(51) 99999-9999');`,
		
		// ADICIONEI A ESTRELA TOYS AQUI
		`INSERT INTO distributors (name, logo_url) VALUES 
			('VIP Import', 'https://placehold.co/100/blue/white?text=VIP'), 
			('Mega Toys', 'https://placehold.co/100/red/white?text=MEGA'),
			('Estrela Toys', 'https://placehold.co/100/yellow/black?text=ESTRELA');`,
		
		// Admin vê as 3 lojas
		`INSERT INTO user_distributors (user_id, distributor_id) VALUES (1, 1), (1, 2), (1, 3);`,
		`INSERT INTO user_distributors (user_id, distributor_id) VALUES (2, 1);`,
	}
	for _, q := range qs { db.Exec(q) }
	c.JSON(200, gin.H{"message": "Banco Recriado! Admin e Lojas (VIP, Mega, Estrela) Prontos."})
}
