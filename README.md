# Tranqueras Goyena

App para los Bomberos Voluntarios de Goyena (Partido de Saavedra, Buenos Aires): ubica en un mapa satelital las tranqueras de entrada a los campos para llegar rápido ante un incendio.

- `index.html`: app de bomberos (privada, con cuenta).
- `cargar.html`: página simple para que los productores carguen la tranquera de su campo, sin cuenta.

Los datos se guardan en Supabase y solo los ven los bomberos aprobados. La clave que aparece en el código es la clave pública ("publishable"); la seguridad está en las reglas de la base de datos.
