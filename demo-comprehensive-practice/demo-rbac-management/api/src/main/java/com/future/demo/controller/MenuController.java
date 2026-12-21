package com.future.demo.controller;

import com.future.demo.service.MenuService;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import javax.annotation.Resource;

@RestController
@RequestMapping("/api/v1/menu")
public class MenuController {

    @Resource
    MenuService menuService;


}
