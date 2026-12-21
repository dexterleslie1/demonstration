package com.future.demo.controller;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class HomeController {
    
    @GetMapping("/")
    public String index(Model model) {
        model.addAttribute("title", "用户和组织管理系统");
        model.addAttribute("message", "欢迎使用Thymeleaf模板引擎！");
        return "index";
    }
    
    @GetMapping("/dept.html")
    public String dept(Model model) {
        return "dept";
    }
}