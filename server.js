    const express = require ('express');

    const app = express();

    const mysql = require('mysql2');

    app.use(express.json());

    const port = 3000 ; 

    const myBDD = mysql.createConnection({
        host : "localhost",
        user : "root" , 
        password : "",
        database :"magasin_db"
    });

    myBDD.connect((err)=>{
        if(err)throw err ; 
        console.log("base de donnes connecter");
    });

    app.post('/produits', (req, res) => {
        const { nom, prix, quantite, categorie } = req.body;

        // Validations avant insertion
        if (!nom || !categorie || prix === undefined || quantite === undefined) {
            return res.status(400).json({ message: "Tous les champs doivent être remplis obligatoirement" });
        }
        if (prix <= 0) {
            return res.status(400).json({ message: "Le prix doit être supérieur à 0" });
        }
        if (quantite < 0) {
            return res.status(400).json({ message: "La quantité ne doit jamais être négative" });
        }

        const sql = "INSERT INTO produits (nom, prix, quantite, categorie) VALUES (?, ?, ?, ?)";
        myBDD.query(sql, [nom, prix, quantite, categorie], (err, resultat) => {
            if (err) {
                return res.status(500).json({ message: "Erreur lors de l'insertion dans la base" });
            }
            res.status(201).json({ message: "Produit ajouté avec succès", produitId: resultat.insertId });
        });
    });

    app.get('/produits' , (req , res)=>{
        const sql = "select * from produits";
        myBDD.query(sql , (err , resultat)=>{
            if(err) throw err ; 
            res.status(200).json(resultat);
        });
    });

    app.get('/produits/:id' , (req , res)=>{
        const id = req.params.id ; 
        const sql = "select * from produits where id = ? ";
        myBDD.query(sql , [id] , (err , resultat)=>{
            if(err) return res.status(500).json({message:"Erreur serveur"}); 
            if(resultat.length == 0){
                return res.status(404).json({message:"Produit non trouvé"});
            }
            res.status(200).json(resultat[0]);
        });
    });

        app.get('/produits/recherche' , (req , res)=>{
        const {categorie, prix_min, prix_max, en_stock} = req.query ; 

        let sql = "select * from produits ";
        let conditions = [] ; 
        let params = [] ; 

        if(categorie){
            conditions.push("categorie = ?");
            params.push(categorie)
        }

        if (prix_min) {
            conditions.push("prix >= ?");
            params.push(prix_min);
        }

        if (prix_max) {
            conditions.push("prix <= ?");
            params.push(prix_max);
        }

        if (en_stock === "true") {
            conditions.push("quantite > 0");
        }

        if (conditions.length > 0) {
            sql += " WHERE " + conditions.join(" AND ");
        }

        myBDD.query(sql, params, (err, resultat) => {
            if (err) return res.status(500).json({ message: "Erreur serveur" });
            res.status(200).json(resultat);
        });
    });


        //pour le put 


        app.put('/produits/:id', (req, res) => {
        const id = req.params.id;
        const { nom, prix, quantite, categorie } = req.body;

        //  Validations
        if (!nom || !categorie || prix === undefined || quantite === undefined) {
            return res.status(400).json({ message: "Tous les champs doivent être remplis obligatoirement" });
        }

        if (prix <= 0) {
            return res.status(400).json({ message: "Le prix doit être supérieur à 0" });
        }

        if (quantite < 0) {
            return res.status(400).json({ message: "La quantité ne peut pas être négative" });
        }

        //  Vérifier que le produit existe
        const sqlSelect = "SELECT * FROM produits WHERE id = ?";
        myBDD.query(sqlSelect, [id], (err, resultat) => {
            if (err) {
                return res.status(500).json({ message: "Erreur serveur" });
            }

            if (resultat.length === 0) {
                return res.status(404).json({ message: "Produit non trouvé" });
            }

            // Mise à jour
            const sqlUpdate = "UPDATE produits SET nom = ?, prix = ?, quantite = ?, categorie = ? WHERE id = ?";
            myBDD.query(sqlUpdate, [nom, prix, quantite, categorie, id], (err, resultatUpdate) => {
                if (err) {
                    return res.status(500).json({ message: "Erreur lors de la modification du produit" });
                }

                return res.status(200).json({ message: "Produit modifié avec succès" });
            });
        });
    });

        app.delete('/produits/:id', (req, res) => {
        const id = req.params.id;

        //  Vérifier que le produit existe
        const sqlSelect = "SELECT * FROM produits WHERE id = ?";
        myBDD.query(sqlSelect, [id], (err, resultat) => {
            if (err) {
                return res.status(500).json({ message: "Erreur serveur" });
            }

            if (resultat.length === 0) {
                return res.status(404).json({ message: "Produit non trouvé" });
            }

            const produit = resultat[0];

            //  Vérifier la règle métier : quantité = 0
            if (produit.quantite > 0) {
                return res.status(400).json({ message: "Suppression interdite : le produit a encore des unités en stock" });
            }

            //  Supprimer le produit
            const sqlDelete = "DELETE FROM produits WHERE id = ?";
            myBDD.query(sqlDelete, [id], (err, resultatDelete) => {
                if (err) {
                    return res.status(500).json({ message: "Erreur lors de la suppression du produit" });
                }

                return res.status(200).json({ message: "Produit supprimé avec succès" });
            });
        });
    });

    app.get('/statistiques', (req, res) => {
        const sql = `
            SELECT 
                COUNT(*) AS total_produits,
                SUM(quantite) AS total_articles_en_stock,
                SUM(prix * quantite) AS valeur_stock_fcfa,
                ROUND(AVG(prix)) AS prix_moyen_fcfa,
                SUM(CASE WHEN quantite = 0 THEN 1 ELSE 0 END) AS produits_rupture_stock
            FROM produits
        `;

        myBDD.query(sql, (err, resultat) => {
            if (err) {
                return res.status(500).json({ message: "Erreur serveur" });
            }

            // resultat[0] contient déjà tous les calculs
            res.status(200).json(resultat[0]);
        });
    });

    app.listen(port , ()=>{
        console.log(`le server est allumer sur le port ${port}`);
    });