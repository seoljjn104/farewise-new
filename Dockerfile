FROM node:20-alpine AS build
WORKDIR /app
ARG VITE_ADMIN_PASS=
ENV VITE_ADMIN_PASS=$VITE_ADMIN_PASS
COPY package.json package-lock.json* ./
RUN npm install
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
