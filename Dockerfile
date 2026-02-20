FROM nginx:1-alpine

COPY app.conf /etc/nginx/conf.d/app.conf
COPY dist /app

EXPOSE 8080
