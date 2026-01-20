# MUDAMOS AQUI: Usando a versão 1.23 que o Gin exige
FROM golang:1.23-alpine

WORKDIR /app

# Copia todos os arquivos da pasta backend para dentro do container
COPY . .

# Baixa as dependências (agora com a versão certa do Go, vai funcionar)
RUN go mod tidy

# Compila
RUN go build -o main .

EXPOSE 8080
CMD ["./main"]
